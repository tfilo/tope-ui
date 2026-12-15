import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Notice } from './Notice';

const meta = {
    title: 'General/Notice',
    component: Notice,
    tags: ['autodocs'],
    argTypes: {
        children: { control: 'text' },
        variant: {
            control: 'select',
            options: ['info', 'success', 'warning', 'danger']
        }
    }
} satisfies Meta<typeof Notice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {
    play: async ({ canvas }) => {
        await expect(canvas.getByTestId('notice')).toHaveTextContent('Používateľ bude hneď aktívny');
        await expect(canvas.getByTestId('notice')).toHaveClass('bg-primary-extra-light');
    },
    args: {
        children: 'Používateľ bude hneď aktívny a dostane e-mail s odkazom, cez ktorý si sám nastaví heslo.',
        variant: 'info',
        'data-testid': 'notice'
    }
};

export const Success: Story = {
    args: {
        children: 'Zmeny boli úspešne uložené.',
        variant: 'success'
    }
};

export const Warning: Story = {
    args: {
        children: 'Platnosť hesla vyprší o 3 dni.',
        variant: 'warning'
    }
};

export const Danger: Story = {
    play: async ({ canvas }) => {
        await expect(canvas.getByTestId('notice')).toHaveClass('bg-danger-light');
    },
    args: {
        children: 'Záznam sa nepodarilo uložiť. Skúste to znova neskôr.',
        variant: 'danger',
        'data-testid': 'notice'
    }
};

export const AllVariants: Story = {
    args: { children: '' },
    render: () => (
        <div className='flex flex-col gap-md'>
            <Notice variant='info'>Informácia pre používateľa.</Notice>
            <Notice variant='success'>Operácia prebehla úspešne.</Notice>
            <Notice variant='warning'>Upozornenie na možný problém.</Notice>
            <Notice variant='danger'>Nastala chyba.</Notice>
        </div>
    )
};
