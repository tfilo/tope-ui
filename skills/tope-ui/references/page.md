# Page

## When to use

Use `Page` as the **root element of one screen (route)**: it gives the screen consistent padding, an optional title, an optional back button and optional action buttons, and spaces its children evenly.

- Render one `Page` per route, inside `Content`. Put `Section`, `Grid`, `Table` and form buttons inside it.
- With `onBack` it shows a back button before the title, for detail and edit screens.
- With `actions` it shows labeled or icon-only buttons beside the title, for page-level commands such as Add or Edit. For actions that belong to one block of content, use `Section` `actions` instead.
- It is a layout component with no form context. For a form screen, the `<form>` element wraps the `Page`, as in the second example below.

## Import

```tsx
import { Page } from '@tfilo/tope-ui';
import { PencilIcon } from '@heroicons/react/16/solid';
```

```tsx
<Page
    data-testid='vehicle-page'
    title='Vehicle detail'
    onBack={() => router.navigate({ to: '/vehicles' })}
    actions={[{ label: 'Upraviť', icon: PencilIcon, onClick: () => startEdit() }]}
>
    <Section title='Basic data'>{/* ... */}</Section>
    <Flex>{/* form buttons */}</Flex>
</Page>
```

Page inside a form:

```tsx
<form
    onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
    }}
    noValidate
>
    <Page title='New vehicle'>{/* fields and buttons */}</Page>
</form>
```

## Props

| Prop           | Type                                           | Required | Default | Description                                                                                                                |
| -------------- | ---------------------------------------------- | -------- | ------- | -------------------------------------------------------------------------------------------------------------------------- |
| `title`        | `string`                                       | No       | -       | Page title. Not rendered when blank.                                                                                       |
| `titleType`    | `'h1' \| 'h2' \| 'h3' \| 'h4' \| 'h5' \| 'h6'` | No       | `'h1'`  | Heading element of the title. It only changes the element, not the look.                                                   |
| `onBack`       | `() => void \| Promise<void>`                  | No       | -       | Shows a back button before the title and calls it on click.                                                                |
| `actions`      | `PageAction[]`                                 | No       | -       | Buttons beside the title. See [Actions](#actions).                                                                         |
| `children`     | `ReactNode`                                    | No       | -       | Page content. Children are laid out in a column with a gap.                                                                |
| `data-testid`  | `string`                                       | No       | -       | Base test id. See [Testing](#testing).                                                                                     |
| `showChildren` | `boolean`                                      | No       | `true`  | When `false`, only the icon is shown. A **string** child is then used as the button `title` (tooltip and accessible name). |

### Behavior notes

- The header row (back button, title and actions) is rendered only when there is a `title`, `onBack` or at least one action.
- Keep one `h1` per screen. Use `titleType='h2'` or lower for a `Page` that is not the main screen heading.
- The back button text (accessible name) comes from the library localization (`setLocalization`), Slovak by default.

### Actions

- Each action is a `Button` with visible `label` and `icon`, both required. `variant` defaults to `'primary'`.
- With `showChildren: false`, only the icon is shown and `label` becomes the tooltip and accessible name.
- From the `mobile` breakpoint (512px) up, actions sit side by side on the right of the header row, vertically centered with the title and back button.
- Below 512px, a single action stays beside the title and shows only its icon. `label` is then the tooltip and accessible name.
- Below 512px, two or more actions are replaced by a "⋮" menu beside the title. Each action is an option with its `label`, `icon`, `disabled` and `onClick`; `variant` is not shown in the menu.
- Action labels must be unique within one `Page`.
- The menu button text (accessible name and tooltip) is `localization.actions`, `Akcie` by default.

## Types

```ts
export type PageAction = {
    label: string;
    icon: Icon;
    onClick: NonNullable<ButtonProps<'button'>['onClick']>;
    disabled?: boolean;
    /** Defaults to primary. */
    variant?: ButtonProps<'button'>['variant'];
    /** Defaults to true. Set false for an icon-only button. */
    showChildren?: ButtonProps<'button'>['showChildren'];
};

export type PageProps = PropsWithChildren<{
    title?: string;
    titleType?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
    onBack?: () => void | Promise<void>;
    actions?: PageAction[];
    'data-testid'?: string;
}>;
```

## Testing

All test ids are derived from the `data-testid` prop. In the table `{testid}` is the value passed to `data-testid`; without the prop no test ids are rendered.

| Element                          | data-testid                       |
| -------------------------------- | --------------------------------- |
| Page (root `<div>`)              | `{testid}`                        |
| Title heading                    | `{testid}_title`                  |
| Back button (with `onBack`)      | `{testid}_back`                   |
| Action button at `{index}`       | `{testid}_action_{index}`         |
| Actions menu button              | `{testid}_actions`                |
| Actions menu option at `{index}` | `{testid}_actions_option_{index}` |

The menu exists only with two or more actions, and then both the action buttons and the menu are in the DOM. Below 512px use the menu test ids, from 512px up the action button ones. A single action always uses its action button test id.

Cypress example:

```ts
cy.get('[data-testid="vehicle-page_title"]').should('have.text', 'Vehicle detail');
cy.get('[data-testid="vehicle-page_back"]').click();
```

Playwright example:

```ts
await expect(page.getByTestId('vehicle-page_title')).toHaveText('Vehicle detail');
await page.getByTestId('vehicle-page_back').click();
```
