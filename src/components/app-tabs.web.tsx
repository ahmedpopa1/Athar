
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
} from "expo-router/ui";

import type { Href } from "expo-router";

import {
  Pressable,
  View,
  Text,
  StyleSheet,
} from "react-native";

const tabs: {
  name: string;
  href: Href;
  label: string;
  icon: string;
}[] = [
  {
    name: "index",
    href: "/",
    label: "الرئيسية",
    icon: "⌂",
  },
  {
    name: "explore",
    href: "/explore",
    label: "الصلاة",
    icon: "☾",
  },
  {
    name: "quran",
    href: "/quran",
    label: "القرآن",
    icon: "۞",
  },
  {
    name: "adhkar",
    href: "/adhkar",
    label: "الأذكار",
    icon: "✧",
  },
  {
    name: "qibla",
    href: "/qibla",
    label: "القبلة",
    icon: "⌖",
  },
];

export default function AppTabs() {
  return (
    <Tabs>
      <View style={styles.container}>
        <TabSlot style={styles.content} />

        <TabList style={styles.tabList}>
          {tabs.map((tab) => (
            <TabTrigger
              key={tab.name}
              name={tab.name}
              href={tab.href}
              asChild
            >
              <TabButton
                label={tab.label}
                icon={tab.icon}
              />
            </TabTrigger>
          ))}
        </TabList>
      </View>
    </Tabs>
  );
}

function TabButton({
  label,
  icon,
  isFocused,
  ...props
}: {
  label: string;
  icon: string;
  isFocused?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  accessibilityRole?: "button" | "tab";
  accessibilityState?: {
    selected?: boolean;
    disabled?: boolean;
  };
  testID?: string;
}) {
  return (
    <Pressable
      {...props}
      style={({ pressed }) => [
        styles.tabButton,
        isFocused && styles.activeTab,
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.tabIcon,
          isFocused && styles.activeText,
        ]}
      >
        {icon}
      </Text>

      <Text
        style={[
          styles.tabLabel,
          isFocused && styles.activeText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#071D18",
  },

  content: {
    flex: 1,
  },

  tabList: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#102B25",
    borderTopWidth: 1,
    borderTopColor: "#294B3D",
    paddingVertical: 9,
    paddingHorizontal: 4,
    width: "100%",
  },

  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },

  activeTab: {
    backgroundColor: "#183D32",
  },

  tabIcon: {
    color: "#AFC3B8",
    fontSize: 22,
  },

  tabLabel: {
    color: "#AFC3B8",
    fontSize: 11,
  },

  activeText: {
    color: "#E8C36A",
    fontWeight: "bold",
  },

  pressed: {
    opacity: 0.7,
  },
});
