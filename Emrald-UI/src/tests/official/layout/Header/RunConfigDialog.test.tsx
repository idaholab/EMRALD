import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import {
  defaultRunConfig,
  type RunConfig,
  RunConfigDialog,
} from '@/components/layout/Header/RunConfigDialog';
import { ensureVariable, render, selectOption } from '../../../test-utils';

function renderDialog(config: RunConfig = defaultRunConfig) {
  const onSave = vi.fn<(config: RunConfig) => void>();
  const onClose = vi.fn();
  render(
    <RunConfigDialog
      open={true}
      config={config}
      onSave={onSave}
      onClose={onClose}
    />,
  );
  return { onSave, onClose, user: userEvent.setup() };
}

describe('RunConfigDialog', () => {
  test('saves edited options using engine property names', async () => {
    ensureVariable('pumpFlow');
    const { onSave, user } = renderDialog();

    const runs = await screen.findByLabelText('Number of runs');
    await user.clear(runs);
    await user.type(runs, '2500');
    const hours = screen.getByLabelText('Hours');
    await user.clear(hours);
    await user.type(hours, '6');
    const threads = screen.getByLabelText('Threads');
    await user.type(threads, '4');

    await user.click(screen.getByRole('tab', { name: 'Output' }));
    await user.type(screen.getByLabelText('Path results file'), 'paths.json');

    await user.click(screen.getByRole('tab', { name: 'Variables' }));
    await user.type(screen.getByLabelText('Output variables'), 'pumpFlow{Enter}');
    await user.click(screen.getByRole('button', { name: 'Add initial value' }));
    await user.type(screen.getByLabelText('Variable'), 'pumpFlow');
    await user.type(screen.getByLabelText('Value'), '5');

    await user.click(screen.getByRole('tab', { name: 'Debug' }));
    await selectOption('Debug level', 'Detailed');

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSave).toHaveBeenCalledWith({
      ...defaultRunConfig,
      runct: 2500,
      runtime: '365.06:00:00',
      threads: 4,
      jsonRes: 'paths.json',
      variables: ['pumpFlow'],
      initVars: [{ varName: 'pumpFlow', value: '5' }],
      debug: 'detailed',
    });
  });

  test('blocks save on invalid input and flags the tab', async () => {
    const { onSave, user } = renderDialog();

    await user.clear(await screen.findByLabelText('Number of runs'));

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByRole('tab', { name: 'General •' })).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  test('requires a URL for WebSocket coupling', async () => {
    const { onSave, user } = renderDialog();

    await user.click(await screen.findByRole('tab', { name: 'Coupling' }));
    await user.click(
      screen.getByLabelText('Couple with an external application'),
    );
    await selectOption('Connection type', 'WebSocket');

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    await user.type(screen.getByLabelText('WebSocket URL'), 'ws://localhost:8080');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSave.mock.calls[0]?.[0].couplingInfo).toMatchObject({
      couplingType: 'WebSocket',
      couplingURL: 'ws://localhost:8080',
    });
  });

  test('drops blank initial-value rows on save', async () => {
    const { onSave, user } = renderDialog();

    await user.click(await screen.findByRole('tab', { name: 'Variables' }));
    await user.click(screen.getByRole('button', { name: 'Add initial value' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSave.mock.calls[0]?.[0].initVars).toEqual([]);
  });

  test('cancel does not save', async () => {
    const { onSave, onClose, user } = renderDialog();

    await user.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });
});
