import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export interface PickedImage {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

/**
 * React Native's FormData expects a file-shaped object (not a DOM Blob).
 * Use this when posting multipart uploads through axios.
 */
export const appendImageToFormData = (
  formData: FormData,
  field: string,
  image: PickedImage
): void => {
  formData.append(field, {
    uri: image.uri,
    name: image.name,
    type: image.type,
  } as unknown as Blob);
};

const MAX_BYTES = 5 * 1024 * 1024;

const fromResult = (result: ImagePicker.ImagePickerResult): PickedImage | null => {
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  const extension = (asset.uri.split('.').pop() || 'jpg').split('?')[0];
  const mime =
    asset.mimeType ||
    (extension === 'png'
      ? 'image/png'
      : extension === 'webp'
      ? 'image/webp'
      : 'image/jpeg');

  return {
    uri: asset.uri,
    name: asset.fileName || `photo-${Date.now()}.${extension === 'jpg' ? 'jpg' : extension}`,
    type: mime,
    size: asset.fileSize,
  };
};

const validate = (asset: PickedImage | null): PickedImage | null => {
  if (!asset) return null;
  if (asset.size && asset.size > MAX_BYTES) {
    Alert.alert('Photo too large', 'Please choose an image smaller than 5 MB.');
    return null;
  }
  return asset;
};

export const pickImageFromLibrary = async (
  aspect: [number, number] = [1, 1]
): Promise<PickedImage | null> => {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    Alert.alert(
      'Photo access needed',
      'Allow photo access in your device settings to choose an image.'
    );
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: Platform.OS !== 'web',
    aspect,
    quality: 0.8,
  });

  return validate(fromResult(result));
};

export const pickImageFromCamera = async (
  aspect: [number, number] = [1, 1]
): Promise<PickedImage | null> => {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    Alert.alert(
      'Camera access needed',
      'Allow camera access in your device settings to take a photo.'
    );
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect,
    quality: 0.8,
  });

  return validate(fromResult(result));
};

/** Ask the user whether to use the camera or their photo library. */
export const pickImage = (aspect: [number, number] = [1, 1]): Promise<PickedImage | null> =>
  new Promise((resolve) => {
    if (Platform.OS === 'web') {
      void pickImageFromLibrary(aspect).then(resolve);
      return;
    }

    Alert.alert('Add a photo', 'Choose a source', [
      {
        text: 'Take photo',
        onPress: () => {
          void pickImageFromCamera(aspect).then(resolve);
        },
      },
      {
        text: 'Choose from library',
        onPress: () => {
          void pickImageFromLibrary(aspect).then(resolve);
        },
      },
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
    ]);
  });
