'use client';

import * as React from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { GridSearchField } from '@/components/core/grid/grid-search-field';
import { PairingPartnerIndicator } from '@/components/main/shared/pairing-status-visual';

import { logger } from '@/lib/default-logger';
import { api } from '@/lib/api';
import { reportApiError } from '@/lib/api-error';
import { classifySearchResults, getSearchResultName } from '@/lib/search-match';
import { SearchMatchHighlight } from '@/components/main/search/search-match-highlight';

/**
 * Veteran Guardian Search Dialog Component
 * Allows searching for and selecting guardians to pair with a veteran
 * This is the reverse of GuardianPairingDialog - we're adding guardians TO veterans
 * 
 * @param {Object} props
 * @param {boolean} props.open - Whether the dialog is open
 * @param {Function} props.onClose - Callback when dialog is closed
 * @param {Function} props.onApply - Callback when guardian is selected (receives selected guardian object)
 * @param {Object} props.veteran - The veteran object to pair a guardian with
 * @param {Array} props.currentGuardian - Current guardian(s) if any
 */
export function VeteranGuardianSearchDialog({ 
  open, 
  onClose, 
  onApply,
  veteran,
  currentGuardian = null
}) {
  
  const [searchQuery, setSearchQuery] = React.useState('');
  const [searchResults, setSearchResults] = React.useState([]);
  const [searchLoading, setSearchLoading] = React.useState(false);
  const [selectedGuardian, setSelectedGuardian] = React.useState(null);
  const searchInputRef = React.useRef(null);

  React.useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [open]);

  // Perform guardian search when debounced query changes
  React.useEffect(() => {
    if (!open) return;
    
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const performSearch = async () => {
      setSearchLoading(true);
      try {
        // Use the general search endpoint which searches for both veterans and guardians
        const response = await api.search({
          lastname: searchQuery.trim(),
          limit: 25,
          status: 'Active'
        });

        // Extract rows from the response
        const allResults = response && response.rows ? response.rows : [];
        
        // Filter to only guardians (rows contain value property with the person data)
        const guardians = allResults.filter(row => {
          const value = row.value || {};
          return value.type === 'Guardian';
        });

        setSearchResults(guardians);
      } catch (error) {
        logger.error('Failed to search guardians:', error);
        reportApiError(error, 'Search failed. Try again.');
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    };

    performSearch();
  }, [searchQuery, open]);

  // Handle guardian selection
  const handleGuardianSelect = React.useCallback((guardian) => {
    const guardianId = guardian.id || guardian.value?.id;
    setSelectedGuardian(guardianId === selectedGuardian ? null : guardian);
  }, [selectedGuardian]);

  // Handle applying selected guardian
  const handleApply = React.useCallback(() => {
    if (selectedGuardian) {
      onApply(selectedGuardian);
      onClose();
    }
  }, [selectedGuardian, onApply, onClose]);

  // Handle closing dialog
  const handleClose = React.useCallback(() => {
    setSearchQuery('');
    setSelectedGuardian(null);
    setSearchResults([]);
    onClose();
  }, [onClose]);

  const formatName = (guardianRow) => {
    return getSearchResultName(guardianRow) || 'Unknown';
  };

  const getGuardianId = (guardianRow) => {
    return guardianRow.id || guardianRow.value?.id;
  };

  const { exactMatches, similarMatches } = React.useMemo(
    () => classifySearchResults(searchResults, searchQuery, 'name'),
    [searchResults, searchQuery]
  );

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
          }
        }
      }}
    >
      <DialogTitle>
        Add Guardian for {veteran?.name_first} {veteran?.name_last}
      </DialogTitle>
      
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, py: 2 }}>
        <GridSearchField
          inputRef={searchInputRef}
          label="Search by guardian last name"
          placeholder="Search by guardian last name..."
          value={searchQuery}
          onChange={setSearchQuery}
          debounceMs={300}
          loading={searchLoading}
        />
        {currentGuardian?.name || currentGuardian?.value?.name ? (
          <PairingPartnerIndicator
            partnerName={currentGuardian?.name || currentGuardian?.value?.name}
          />
        ) : null}

        {!searchLoading && searchQuery.trim() && searchResults.length === 0 && (
          <Alert severity="info">
            No guardians found matching &quot;{searchQuery}&quot;
          </Alert>
        )}

        {searchResults.length > 0 && (
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1, color: 'text.secondary' }}>
              Select a guardian:
            </Typography>
            {searchResults.length >= 25 ? (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                Showing the first 25 results
              </Typography>
            ) : null}
            <List sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
              {exactMatches.map((guardianRow) => {
                const guardianId = getGuardianId(guardianRow);
                const guardianValue = guardianRow.value || guardianRow;
                return (
                  <ListItem
                    key={guardianId}
                    disablePadding
                    secondaryAction={
                      <Checkbox
                        edge="end"
                        checked={selectedGuardian?.id === guardianId || selectedGuardian?.value?.id === guardianId}
                        onChange={() => handleGuardianSelect(guardianRow)}
                        inputProps={{ 'aria-labelledby': `guardian-${guardianId}` }}
                      />
                    }
                  >
                    <ListItemButton
                      onClick={() => handleGuardianSelect(guardianRow)}
                      sx={{ py: 1, minHeight: 56 }}
                    >
                      <ListItemText
                        primary={
                          <Typography component="span" variant="body1">
                            <SearchMatchHighlight
                              text={formatName(guardianRow)}
                              query={searchQuery}
                            />
                          </Typography>
                        }
                        secondary={guardianValue.status || 'No status'}
                        id={`guardian-${guardianId}`}
                      />
                    </ListItemButton>
                  </ListItem>
                );
              })}
              {similarMatches.length > 0 ? (
                <ListItem
                  disablePadding
                  sx={{
                    display: 'block',
                    backgroundColor: '#f8fafc',
                    '.dark &': { backgroundColor: 'background.level1' },
                  }}
                >
                  <Box sx={{ px: 2, py: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      Similar matches ({similarMatches.length})
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Close spelling or phonetic matches
                    </Typography>
                  </Box>
                </ListItem>
              ) : null}
              {similarMatches.map((guardianRow) => {
                const guardianId = getGuardianId(guardianRow);
                const guardianValue = guardianRow.value || guardianRow;
                return (
                  <ListItem
                    key={guardianId}
                    disablePadding
                    secondaryAction={
                      <Checkbox
                        edge="end"
                        checked={selectedGuardian?.id === guardianId || selectedGuardian?.value?.id === guardianId}
                        onChange={() => handleGuardianSelect(guardianRow)}
                        inputProps={{ 'aria-labelledby': `guardian-${guardianId}` }}
                      />
                    }
                  >
                    <ListItemButton
                      onClick={() => handleGuardianSelect(guardianRow)}
                      sx={{ py: 1, minHeight: 64 }}
                    >
                      <ListItemText
                        primary={
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                            <Typography component="span" variant="body1">
                              {getSearchResultName(guardianRow)}
                            </Typography>
                            <Chip
                              label="Similar"
                              size="small"
                              variant="outlined"
                              sx={{ color: 'text.secondary', borderColor: 'divider', fontWeight: 500 }}
                            />
                          </Stack>
                        }
                        secondary={
                          <Stack spacing={0.25}>
                            <Typography variant="caption">{guardianValue.status || 'No status'}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              Verify DOB &amp; city before selecting
                            </Typography>
                          </Stack>
                        }
                        id={`guardian-${guardianId}`}
                      />
                    </ListItemButton>
                  </ListItem>
                );
              })}
            </List>
          </Box>
        )}

        {!searchQuery.trim() && (
          <Alert severity="info">
            Start typing a guardian last name to search
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2, pt: 0 }}>
        <Button onClick={handleClose} variant="outlined">
          Cancel
        </Button>
        <Button 
          onClick={handleApply} 
          variant="contained"
          disabled={!selectedGuardian || searchLoading}
        >
          Select Guardian
        </Button>
      </DialogActions>
    </Dialog>
  );
}
