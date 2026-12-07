import * as Location from 'expo-location';

export interface DeviceLocation {
  coordinates: [number, number];
  latitude: number;
  longitude: number;
}

export const getCurrentLocation = async (): Promise<DeviceLocation | null> => {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return null;

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const longitude = position.coords.longitude;
  const latitude = position.coords.latitude;

  return { coordinates: [longitude, latitude], longitude, latitude };
};
