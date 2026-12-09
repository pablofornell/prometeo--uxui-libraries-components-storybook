import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { Button } from './Button';
import { PageHeader } from './Panel';

const meta = {
  title: 'Helios/Layout/PageHeader',
  component: PageHeader,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The title row at the top of a page: an `h1` title, an optional subtitle with counts or context, and an `actions` slot aligned right. ' +
          'The title truncates before the actions shrink, so the buttons always stay visible.',
      },
    },
  },
  args: { title: 'Runs', subtitle: '412 runs · 3 running · 2 queued' },
  argTypes: { actions: { table: { disable: true } } },
  render: (args) => (
    <PageHeader
      {...args}
      actions={
        <>
          <Button variant="outline" icon="refresh">Reload</Button>
          <Button variant="primary" icon="plus">New run</Button>
        </>
      }
    />
  ),
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const TitleOnly: Story = {
  parameters: { docs: { description: { story: 'No subtitle and no actions.' } } },
  args: { title: 'Strategies', subtitle: '' },
  render: (args) => <PageHeader {...args} />,
};
