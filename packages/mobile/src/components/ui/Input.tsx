import React from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

export const Input = React.forwardRef<TextInput, InputProps>(
  ({ label, error, hint, containerClassName = '', multiline, style, ...props }, ref) => (
    <View className={`w-full mb-4 ${containerClassName}`}>
      {label ? (
        <Text className="text-sm font-semibold text-slate-700 mb-1.5">{label}</Text>
      ) : null}
      <TextInput
        ref={ref}
        placeholderTextColor="#94a3b8"
        multiline={multiline}
        style={[
          multiline ? { minHeight: 96, textAlignVertical: 'top' } : undefined,
          style,
        ]}
        className={`w-full px-4 py-3 bg-white border ${
          error ? 'border-red-400' : 'border-slate-200'
        } rounded-xl text-slate-900`}
        {...props}
      />
      {hint && !error ? (
        <Text className="text-xs text-slate-500 mt-1.5">{hint}</Text>
      ) : null}
      {error ? <Text className="text-xs text-red-500 mt-1.5">{error}</Text> : null}
    </View>
  )
);

Input.displayName = 'Input';
