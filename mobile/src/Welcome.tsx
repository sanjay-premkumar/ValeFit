import React, { useContext, useState } from "react";
import {
  Image,
  View,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Valley } from "./Art";
import { T, Palette, row, Button } from "./ui";
export function Welcome({ finish }: { finish: (name: string) => void }) {
  const [name, set] = useState(""),
    p = useContext(Palette);
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, padding: 22, gap: 18 }}
        >
          <View
            style={{
              borderRadius: 34,
              overflow: "hidden",
              minHeight: 320,
              flex: 1,
              padding: 24,
              gap: 24,
            }}
          >
            <Valley />
            <View style={row}>
              <Image
                source={require("../assets/splash.png")}
                style={{ width: 34, height: 34 }}
              />
              <T color="white" size={23} bold>
                ValeFit
              </T>
            </View>
            <T color="white" size={46} bold>
              Be well.{"\n"}Live fit.
            </T>
          </View>
          <T size={25} bold>
            Welcome to ValeFit
          </T>
          <T color={p.muted} style={{ lineHeight: 22 }}>
            Explore a sample week of walking, water and sleep. No Apple Health
            access needed.
          </T>
          <TextInput
            accessibilityLabel="First name"
            maxLength={20}
            value={name}
            onChangeText={set}
            placeholder="First name (optional)"
            placeholderTextColor={p.muted}
            returnKeyType="done"
            style={{
              padding: 18,
              borderRadius: 18,
              backgroundColor: p.panel,
              color: p.ink,
              fontSize: 16,
            }}
          />
          <Button text="Explore my week" onPress={() => finish(name.trim())} />
          <T size={13} color={p.muted} style={{ textAlign: "center" }}>
            Your preferences stay on this device.
          </T>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
