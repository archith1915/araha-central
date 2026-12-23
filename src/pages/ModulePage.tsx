import { Card, Flex, Heading, Text } from "@radix-ui/themes";

export function ModulePage({ title, description }: { title: string; description: string }) {
  return <Flex direction="column" gap="4"><Heading size="7" weight="medium">{title}</Heading><Card size="3"><Flex direction="column" gap="2"><Heading size="4" weight="medium">Not implemented yet</Heading><Text color="gray">{description}</Text><Text size="2" color="gray">This module is unavailable until its data model, privacy requirements, and workflows are implemented and tested.</Text></Flex></Card></Flex>;
}
