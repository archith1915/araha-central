import { Card, Stack, Text, Title } from "@mantine/core";

export function ModulePage({ title, description }: { title: string; description: string }) {
  return (
    <Stack gap="lg">
      <Title order={1}>{title}</Title>
      <Card withBorder radius="md" padding="lg">
        <Stack gap="sm">
          <Title order={3}>Not implemented yet</Title>
          <Text c="dimmed">{description}</Text>
          <Text c="dimmed" size="sm">This module is unavailable until its data model, privacy requirements, and workflows are implemented and tested.</Text>
        </Stack>
      </Card>
    </Stack>
  );
}
