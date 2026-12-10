import { View } from 'react-native'
import React, { ReactNode } from 'react'
import { styles } from './style';

export default function MediumCard({ children }: { children?: ReactNode }) {
  return (
    <View style={styles.container}>
      {children}
    </View>
  )
}