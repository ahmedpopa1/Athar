import { Tabs } from "expo-router";
import { Text } from "react-native";

const tabIcons: Record<string, string> = {
  index: "⌂",
  explore: "☾",
  quran: "۞",
  adhkar: "✧",
  qibla: "⌖",
};

export default function AppTabs() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        lazy: true,
        freezeOnBlur: true,

        tabBarStyle: {
          backgroundColor: "#102B25",
          borderTopWidth: 1,
          borderTopColor: "#294B3D",
          height: 68,
          paddingTop: 7,
          paddingBottom: 7,
        },

        tabBarActiveTintColor: "#E8C36A",
        tabBarInactiveTintColor: "#AFC3B8",

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },

        tabBarIcon: ({ focused }) => (
          <Text
            style={{
              fontSize: 22,
              color: focused ? "#E8C36A" : "#AFC3B8",
            }}
          >
            {tabIcons[route.name]}
          </Text>
        ),
      })}
    >
      <Tabs.Screen name="index" options={{ title: "الرئيسية" }} />

      <Tabs.Screen name="explore" options={{ title: "الصلاة" }} />

      <Tabs.Screen name="quran" options={{ title: "القرآن" }} />

      <Tabs.Screen name="adhkar" options={{ title: "الأذكار" }} />

      <Tabs.Screen name="qibla" options={{ title: "القبلة" }} />
    </Tabs>
  );
}
