import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Footer from "./Footer";

const meta: Meta<typeof Footer> = {
  component: Footer,
  title: "Components/Footer",
};

export default meta;
type Story = StoryObj<typeof Footer>;

export const Default: Story = {};
