import { StyleProp, View, ViewStyle } from 'react-native'
import React, { ReactNode } from 'react'
import { styles } from './style';

type Props = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export default function LargeCard({ children, style }: Props) {
  return (
    <View style={[styles.container, style]}>
      {children}
    </View>
  )
}