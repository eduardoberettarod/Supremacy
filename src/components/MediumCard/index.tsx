import { TouchableOpacity, TouchableOpacityProps } from 'react-native'
import React, { ReactNode } from 'react'
import { styles } from './style';


export default function MediumCard({
  children,
  style,
  activeOpacity = 0.8,
  ...rest
}: { children?: ReactNode } & TouchableOpacityProps) {
  return (
    <TouchableOpacity
      {...rest}
      activeOpacity={activeOpacity}
      style={[styles.container, style]}
    >
      {children}
    </TouchableOpacity>
  )
}
