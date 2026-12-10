import { Pressable, PressableProps } from 'react-native'
import React, { ReactNode } from 'react'
import { styles } from './style';


export default function MediumCard({ children, ...rest }: { children?: ReactNode } & PressableProps) {
  return (
    <Pressable style={styles.container} {...rest}>
      {children}
    </Pressable>
  )
}