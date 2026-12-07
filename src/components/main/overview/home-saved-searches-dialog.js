'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { Trash as TrashIcon } from '@phosphor-icons/react/dist/ssr/Trash';

export function HomeSaveSearchDialog({ open, onClose, onSave }) {
  const [name, setName] = React.useState('');

  React.useEffect(() => {
    if (!open) {
      setName('');
    }
  }, [open]);

  const trimmed = name.trim();
  const canSave = trimmed.length > 0;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="home-save-search-title">
      <DialogTitle id="home-save-search-title">Save Search</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          label="Name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          sx={{ mt: 1 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={!canSave} onClick={() => onSave(trimmed)}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function HomeLoadSearchDialog({ open, onClose, searches, onLoad, onDelete }) {
  const listId = React.useId();

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="home-load-search-title">
      <DialogTitle id="home-load-search-title">Load Search</DialogTitle>
      <DialogContent>
        <Stack spacing={1} component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {searches.map((search, index) => {
            const labelId = `${listId}-search-${index}`;
            return (
              <Stack
                key={search.name}
                component="li"
                direction="row"
                spacing={1}
                sx={{ alignItems: 'center', justifyContent: 'space-between' }}
              >
                <Button
                  id={labelId}
                  variant="text"
                  sx={{ justifyContent: 'flex-start', flex: 1 }}
                  onClick={() => onLoad(search)}
                >
                  {search.name}
                </Button>
                <IconButton
                  aria-label="Delete saved search"
                  aria-describedby={labelId}
                  onClick={() => onDelete(search.name)}
                >
                  <TrashIcon />
                </IconButton>
              </Stack>
            );
          })}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}