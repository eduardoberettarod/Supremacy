import React, { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

// Nota discreta que separa "categoria" de "receita".
function CategoryInfoNote() {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => setOpen((value) => !value)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.header}
      >
        <MaterialCommunityIcons name="information-outline" size={16} color={colors.gray[500]} />
        <Text style={styles.title}>Categorias e receitas: qual a diferença?</Text>
        <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.gray[500]} />
      </Pressable>

      <Text style={styles.summary}>
        Categorias classificam movimentações, como Alimentação, Transporte e Salário. Receitas são entradas reais de
        dinheiro, como o recebimento de salário ou um pagamento; criar uma categoria “Salário” não registra essa entrada.
      </Text>

      {open && (
        <View style={styles.body}>
          <Text style={styles.text}>
            <Text style={styles.strong}>Categorias</Text> organizam e classificam suas movimentações, como Alimentação,
            Lazer, Transporte e Moradia. Podem ser de despesa ou de receita, e só as de despesa aceitam teto
            orçamentário.
          </Text>
          <Text style={styles.text}>
            <Text style={styles.strong}>Receitas</Text> são entradas reais de dinheiro: salário, pagamentos recebidos,
            vendas ou outras fontes de renda. Registrar uma receita é adicionar uma movimentação com valor, data, conta
            e categoria.
          </Text>
          <Text style={styles.note}>
            Criar uma categoria chamada “Salário” não registra o recebimento do salário. São funções diferentes.
          </Text>
        </View>
      )}
    </View>
  );
}

export default memo(CategoryInfoNote);

const styles = StyleSheet.create({
  card: {
    marginTop: 12,
    borderRadius: 16,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.border,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 6 },
  title: { flex: 1, color: colors.gray[400], fontFamily: fonts.medium, fontSize: 12 },
  summary: { paddingHorizontal: 12, paddingBottom: 10, color: colors.gray[400], fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  body: { gap: 8, paddingHorizontal: 12, paddingBottom: 12 },
  text: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  strong: { color: colors.gray[300], fontFamily: fonts.semibold },
  note: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
});
