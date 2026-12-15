/* eslint-disable testing-library/no-node-access -- tests verify DOM textarea count and modal aria-hidden cleanup */
import React from 'react';
import Drawer from '@mui/material/Drawer';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import TextareaAutosize from '@mui/material/TextareaAutosize';
import TextField from '@mui/material/TextField';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('MUI test stand-ins in jest-setup', () => {
  test('TextareaAutosize renders a single textarea without calling getComputedStyle', () => {
    const computedStyleSpy = jest.spyOn(window, 'getComputedStyle');
    computedStyleSpy.mockClear();

    const ref = React.createRef();
    const handleChange = jest.fn();

    render(
      <>
        <TextField multiline minRows={3} maxRows={6} label="Notes" defaultValue="Hello" />
        <TextareaAutosize
          ref={ref}
          aria-label="Standalone notes"
          minRows={2}
          maxRows={5}
          defaultValue="Initial"
          onChange={handleChange}
        />
      </>
    );

    const textareas = document.querySelectorAll('textarea');
    expect(textareas).toHaveLength(2);
    expect(computedStyleSpy).not.toHaveBeenCalled();

    const notesInput = screen.getByRole('textbox', { name: 'Notes' });
    const standaloneInput = screen.getByRole('textbox', { name: 'Standalone notes' });

    expect(ref.current).toBe(standaloneInput);
    expect(standaloneInput).not.toHaveAttribute('minRows');
    expect(standaloneInput).not.toHaveAttribute('maxRows');

    computedStyleSpy.mockClear();
    fireEvent.change(notesInput, { target: { value: 'Hello world' } });
    fireEvent.change(standaloneInput, { target: { value: 'Updated' } });

    expect(notesInput).toHaveValue('Hello world');
    expect(standaloneInput).toHaveValue('Updated');
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(computedStyleSpy).not.toHaveBeenCalled();
  });

  test('Slide (Drawer) opens and completes exit transition within 10ms', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const onEntered = jest.fn();
    const onExited = jest.fn();

    function DrawerHarness() {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open sheet
          </button>
          <button type="button">Outside</button>
          <Drawer
            anchor="bottom"
            open={open}
            onClose={() => setOpen(false)}
            SlideProps={{ onEntered, onExited }}
          >
            <div role="dialog" aria-label="Test sheet">
              <button type="button" onClick={() => setOpen(false)}>
                Close sheet
              </button>
            </div>
          </Drawer>
        </>
      );
    }

    render(<DrawerHarness />);

    await user.click(screen.getByRole('button', { name: 'Open sheet' }));
    expect(screen.getByRole('dialog', { name: 'Test sheet' })).toBeInTheDocument();
    expect(onEntered).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Close sheet' }));
    act(() => {
      jest.advanceTimersByTime(10);
    });

    expect(onExited).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog', { name: 'Test sheet' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Outside' })).not.toHaveAttribute('aria-hidden', 'true');
  });

  test('Grow (Menu) opens and completes exit transition within 10ms', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const onEntered = jest.fn();
    const onExited = jest.fn();

    function MenuHarness() {
      const [anchorEl, setAnchorEl] = React.useState(null);
      return (
        <>
          <button type="button" onClick={(event) => setAnchorEl(event.currentTarget)}>
            Open menu
          </button>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
            TransitionProps={{ onEntered, onExited }}
          >
            <MenuItem onClick={() => setAnchorEl(null)}>Item A</MenuItem>
          </Menu>
        </>
      );
    }

    render(<MenuHarness />);

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(screen.getByRole('menuitem', { name: 'Item A' })).toBeInTheDocument();
    expect(onEntered).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('menuitem', { name: 'Item A' }));
    act(() => {
      jest.advanceTimersByTime(10);
    });

    expect(onExited).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menuitem', { name: 'Item A' })).not.toBeInTheDocument();
  });
});
