import { View, Text } from 'react-native'
import React from 'react'
import { styles } from './style';

type Props = {
  title: string
}

export default function TextHeader({ title }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
    </View>
  )
}