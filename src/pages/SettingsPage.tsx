import { Badge, Button, Card, Grid, Group, Stack, Text, Title } from "@mantine/core";
import { MoonIcon, SunIcon } from "@radix-ui/react-icons";
import { useArahaTheme, type ArahaTheme } from "../providers/ThemeProvider";

const themes: { id: ArahaTheme; name: string; description: string; icon: typeof SunIcon }[] = [
  { id: "white", name: "White", description: "A clean, neutral workspace with clear contrast.", icon: SunIcon },
  { id: "black", name: "Black", description: "A deep, low-glare workspace for darker environments.", icon: MoonIcon },
  { id: "sepia", name: "Sepia", description: "A warm, paper-inspired workspace with softer neutrals.", icon: SunIcon }
];

export function SettingsPage() {
  const { theme, setTheme } = useArahaTheme();

  return (
    <Stack gap="xl">
      <Stack gap="xs">
        <Text c="dimmed" size="xs" fw={600} tt="uppercase">Preferences</Text>
        <Title order={1}>Settings</Title>
        <Text c="dimmed">Make Araha Central feel right for your workspace.</Text>
      </Stack>
      <Stack gap="md">
        <Group justify="space-between">
          <Title order={3}>Appearance</Title>
          <Badge color="olive" variant="light">3 themes</Badge>
        </Group>
        <Text c="dimmed" size="sm">Choose a theme. Your selection is saved on this device and applied across the application.</Text>
        <Grid>
          {themes.map((option) => {
            const Icon = option.icon;
            const selected = theme === option.id;
            return (
              <Grid.Col key={option.id} span={{ base: 12, sm: 4 }}>
                <Card withBorder radius="md" padding="lg">
                  <Stack gap="md">
                    <Group justify="space-between">
                      <Icon width="20" height="20" />
                      {selected && <Badge color="olive">Active</Badge>}
                    </Group>
                    <Stack gap={4}>
                      <Title order={4}>{option.name}</Title>
                      <Text c="dimmed" size="sm">{option.description}</Text>
                    </Stack>
                    <Button
                      color="olive"
                      variant={selected ? "light" : "default"}
                      onClick={() => setTheme(option.id)}
                      disabled={selected}
                    >
                      {selected ? "Selected" : "Use theme"}
                    </Button>
                  </Stack>
                </Card>
              </Grid.Col>
            );
          })}
        </Grid>
      </Stack>
    </Stack>
  );
}
