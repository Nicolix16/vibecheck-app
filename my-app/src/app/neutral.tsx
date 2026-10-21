import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * Pantalla neutra de la salida rápida (celular). Parece una simple lista de notas
 * y no tiene ningún enlace visible de regreso a la app.
 */
export default function Neutral() {
  const [items, setItems] = useState(['Pan', 'Leche', 'Arroz']);
  const [nuevo, setNuevo] = useState('');

  return (
    <SafeAreaView style={styles.safe}>
      <Text style={styles.titulo}>Lista de compras</Text>
      {items.map((i) => (
        <Text key={i} style={styles.item}>
          ☐ {i}
        </Text>
      ))}
      <View style={styles.fila}>
        <TextInput value={nuevo} onChangeText={setNuevo} placeholder="Agregar…" style={styles.input} />
        <Pressable
          onPress={() => {
            if (nuevo.trim()) setItems([...items, nuevo.trim()]);
            setNuevo('');
          }}
          style={styles.btn}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>+</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFDF5', padding: 20, gap: 10 },
  titulo: { fontSize: 24, fontWeight: '700', color: '#333', marginBottom: 8 },
  item: { fontSize: 17, color: '#444' },
  fila: { flexDirection: 'row', gap: 8, marginTop: 8 },
  input: { flex: 1, borderBottomWidth: 1, borderColor: '#ccc', fontSize: 16, paddingVertical: 6 },
  btn: { backgroundColor: '#888', width: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
