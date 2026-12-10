import { hiddenScrollIndicators } from "../theme/scrollbars";
import React, { useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { Btn, Field, Sheet, Txt, usePalette } from "./ui";
export type Option = { id: string; label: string };
export function Select({
  value,
  onChange,
  options,
  placeholder,
  bg,
}: {
  value: string;
  onChange: (id: string) => void;
  options: Option[];
  placeholder: string;
  bg?: string;
}) {
  const [open, setOpen] = useState(false),
    [q, setQ] = useState(""),
    p = usePalette();
  const data = useMemo(
    () =>
      options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())),
    [options, q],
  );
  return (
    <>
      <Btn
        bg={bg}
        style={bg ? { flex: 1 } : undefined}
        onPress={() => {
          setQ("");
          setOpen(true);
        }}
      >
        {options.find((o) => o.id === value)?.label || placeholder} ▾
      </Btn>
      <Sheet visible={open} onClose={() => setOpen(false)} title={placeholder}>
        <View style={{ padding: 12 }}>
          <Field value={q} onChangeText={setQ} placeholder="Search" />
        </View>
        <FlatList
          {...hiddenScrollIndicators}
          data={data}
          keyExtractor={(o) => o.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                onChange(item.id);
                setOpen(false);
              }}
              style={{
                padding: 16,
                borderBottomWidth: 1,
                borderColor: p.border,
                backgroundColor: value === item.id ? p.input : p.card,
              }}
            >
              <Txt bold>{item.label}</Txt>
            </Pressable>
          )}
        />
      </Sheet>
    </>
  );
}
