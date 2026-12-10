import React, { memo } from 'react';
import { Text, View } from 'react-native';
import HealthCard from '@/components/HealthCard';
import { styles } from './style';

type Props = { weightKg: number; heightM: number };

const decimal = (n: number, digits: number) => n.toFixed(digits).replace('.', ',');

// Ficha de medidas: linhas simples separadas por um filete.
function BodyCard({ weightKg, heightM }: Props) {
  const bmi = weightKg / (heightM * heightM);

  return (
    <HealthCard title="Dados corporais" value={decimal(weightKg, 1)} unit="kg" caption="Peso atual">
      <View style={styles.row}>
        <Text style={styles.name}>Altura</Text>
        <Text style={styles.data}>{decimal(heightM, 2)} m</Text>
      </View>
      <View style={[styles.row, styles.divider]}>
        <Text style={styles.name}>IMC</Text>
        <Text style={styles.data}>{decimal(bmi, 1)}</Text>
      </View>
    </HealthCard>
  );
}

export default memo(BodyCard);
