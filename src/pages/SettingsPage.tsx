import { Badge, Button, Card, Flex, Grid, Heading, Separator, Text } from "@radix-ui/themes";
import { CheckIcon, MoonIcon, SunIcon } from "@radix-ui/react-icons";
import { useArahaTheme, type ArahaTheme } from "../providers/ThemeProvider";

const themes: { id: ArahaTheme; name: string; description: string; appearance: "light" | "dark"; grayColor: "gray" | "sand"; icon: typeof SunIcon }[] = [
  { id: "white", name: "White", description: "A crisp, neutral workspace with clear contrast.", appearance: "light", grayColor: "gray", icon: SunIcon },
  { id: "black", name: "Black", description: "A deep, low-glare workspace for darker environments.", appearance: "dark", grayColor: "gray", icon: MoonIcon },
  { id: "sepia", name: "Sepia", description: "A warm, paper-inspired workspace with softer neutrals.", appearance: "light", grayColor: "sand", icon: SunIcon }
];

export function SettingsPage() {
  const { theme, setTheme } = useArahaTheme();

  return (
    <Flex direction="column" gap="5">
      <Flex direction="column" gap="1">
        <Text size="2" color="gray">PREFERENCES</Text>
        <Heading size="8" weight="medium">Settings</Heading>
        <Text color="gray">Make Araha Central feel right for your workspace.</Text>
      </Flex>

      <Flex direction="column" gap="3">
        <Flex align="center" justify="between">
          <Heading size="4" weight="medium">Appearance</Heading>
          <Badge color="olive" variant="soft">3 themes</Badge>
        </Flex>
        <Text color="gray" size="2">Choose a theme. Your selection is saved on this device and applied across the application.</Text>
        <Grid columns={{ initial: "1", sm: "3" }} gap="3">
          {themes.map((option) => {
            const Icon = option.icon;
            const selected = theme === option.id;
            return (
              <Card key={option.id} size="3" variant={selected ? "surface" : "classic"}>
                <Flex direction="column" gap="3">
                  <Flex align="center" justify="between">
                    <Icon width="20" height="20" />
                    {selected ? <Badge color="olive"><CheckIcon /> Active</Badge> : null}
                  </Flex>
                  <Flex direction="column" gap="1">
                    <Heading size="4" weight="medium">{option.name}</Heading>
                    <Text color="gray" size="2">{option.description}</Text>
                  </Flex>
                  <Separator size="4" />
                  <Button variant={selected ? "solid" : "soft"} color="olive" onClick={() => setTheme(option.id)} disabled={selected}>
                    {selected ? "Selected" : "Use theme"}
                  </Button>
                </Flex>
              </Card>
            );
          })}
        </Grid>
      </Flex>
    </Flex>
  );
}
