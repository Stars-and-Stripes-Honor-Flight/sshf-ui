'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import { useTheme } from '@mui/material/styles';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import useMediaQuery from '@mui/material/useMediaQuery';

const HEADER_Z_INDEX = 1100;
/** Below the main nav (1000) and above row content. Menus stay at 1300. */
const PAGE_HEADER_Z_INDEX = 10;
const PAGE_STICKY_TOP = 'calc(var(--AppHeader-height, 56px) + var(--GridChrome-height, 0px))';

export function DataTable({
  columns,
  hideHead,
  hover,
  onClick,
  onDeselectAll,
  onDeselectOne,
  onSelectOne,
  onSelectAll,
  rows,
  selectable,
  selected,
  uniqueRowId,
  boundedScroll = false,
  pinFirstColumn = false,
  stickyHeader = false,
  stickyTop = false,
  renderRowDivider,
  sx: tableSx,
  ...props
}) {
  const theme = useTheme();
  const mqMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isMobile = mqMobile || (typeof window !== 'undefined' && window.innerWidth > 0 && window.innerWidth <= 899);
  const selectedSome = (selected?.size ?? 0) > 0 && (selected?.size ?? 0) < rows.length;
  const selectedAll = rows.length > 0 && selected?.size === rows.length;

  const stickyEnabled = boundedScroll && !isMobile;
  const pageStickyRequested = Boolean(stickyTop) && !boundedScroll;
  const pageSticky = pageStickyRequested && !isMobile;
  const pageStickyTop = typeof stickyTop === 'string' ? stickyTop : PAGE_STICKY_TOP;
  const headerBackground = pageSticky
    ? theme.palette.background.paper
    : (theme.palette.background.level1 ?? theme.palette.background.paper);
  const stickySurface = stickyEnabled || pageSticky;
  const stickyHeaderDivider = (theme) =>
    `inset 0 -1px 0 0 ${theme.palette.divider}`;

  const table = (
    <Table
      {...props}
      stickyHeader={stickyEnabled || stickyHeader}
      sx={{
        ...(stickySurface ? { borderCollapse: 'separate', borderSpacing: 0 } : {}),
        ...tableSx,
      }}
    >
      <TableHead
        sx={{ ...(hideHead && { visibility: 'collapse', '--TableCell-borderWidth': 0 }) }}
        data-header-surface={stickySurface ? 'opaque' : undefined}
        data-header-background={stickySurface ? headerBackground : undefined}
        data-header-shadow={stickySurface ? 'true' : undefined}
        data-z-index={stickyEnabled ? String(HEADER_Z_INDEX) : pageSticky ? String(PAGE_HEADER_Z_INDEX) : undefined}
        data-sticky-header-border={stickySurface ? 'true' : undefined}
      >
        <TableRow>
          {selectable ? (
            <TableCell padding="checkbox" sx={{ width: '40px', minWidth: '40px', maxWidth: '40px' }}>
              <Checkbox
                checked={selectedAll}
                indeterminate={selectedSome}
                onChange={(event) => {
                  if (selectedAll) {
                    onDeselectAll?.(event);
                  } else {
                    onSelectAll?.(event);
                  }
                }}
              />
            </TableCell>
          ) : null}
          {columns.map((column, columnIndex) => {
            const isPinned = pinFirstColumn && stickyEnabled && columnIndex === 0;
            return (
              <TableCell
                key={column.name}
                component="th"
                scope="col"
                role="columnheader"
                data-pinned={isPinned ? 'true' : undefined}
                data-sticky={
                  boundedScroll
                    ? stickyEnabled
                      ? 'true'
                      : 'false'
                    : pageStickyRequested
                      ? pageSticky
                        ? 'true'
                        : 'false'
                      : undefined
                }
                data-sticky-top={pageSticky ? pageStickyTop : undefined}
                sx={{
                  width: column.width,
                  minWidth: column.width,
                  maxWidth: column.width,
                  ...(column.align && { textAlign: column.align }),
                  ...column.cellSx,
                  ...(pageStickyRequested && {
                    scrollMarginTop: PAGE_STICKY_TOP,
                  }),
                  ...(stickyEnabled && {
                    position: 'sticky',
                    top: 0,
                    zIndex: HEADER_Z_INDEX,
                    backgroundColor: headerBackground,
                    borderBottom: 'none',
                    boxShadow: (theme) =>
                      `0 2px 6px -2px rgba(16, 24, 40, 0.18), ${stickyHeaderDivider(theme)}`,
                  }),
                  ...(pageSticky && {
                    position: 'sticky',
                    top: pageStickyTop,
                    zIndex: PAGE_HEADER_Z_INDEX,
                    backgroundColor: headerBackground,
                    borderBottom: 'none',
                    boxShadow: (theme) =>
                      `0 2px 6px -2px rgba(16, 24, 40, 0.18), ${stickyHeaderDivider(theme)}`,
                  }),
                  ...(isPinned &&
                    stickyEnabled && {
                      left: 0,
                      zIndex: HEADER_Z_INDEX + 1,
                      borderRight: '1px solid',
                      borderColor: 'divider',
                      borderBottom: 'none',
                      boxShadow: (theme) =>
                        `6px 0 8px -4px rgba(16, 24, 40, 0.18), 0 2px 6px -2px rgba(16, 24, 40, 0.18), ${stickyHeaderDivider(theme)}`,
                    }),
                }}
              >
                {column.hideName ? null : column.name}
              </TableCell>
            );
          })}
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((row, index) => {
          const rowId = row.id ? row.id : uniqueRowId?.(row);
          const rowSelected = rowId ? selected?.has(rowId) : false;
          const rowDivider = renderRowDivider?.(row, index);

          if (rowDivider) {
            return (
              <TableRow key={rowId || `divider-${index}`}>
                <TableCell
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  sx={{
                    p: 0,
                    backgroundColor: '#f8fafc',
                    '.dark &': { backgroundColor: 'background.level1' },
                  }}
                >
                  {rowDivider}
                </TableCell>
              </TableRow>
            );
          }

          return (
            <TableRow
              hover={hover}
              key={rowId}
              selected={rowSelected}
              {...(onClick && {
                onClick: (event) => {
                  onClick(event, row);
                },
              })}
              sx={{
                ...(onClick && {
                  cursor: 'pointer',
                  '&:hover': {
                    backgroundColor: 'var(--mui-palette-action-hover)',
                  },
                  '&:active': {
                    backgroundColor: 'var(--mui-palette-action-selected)',
                  },
                  transition: 'background-color 0.15s ease-in-out',
                }),
              }}
            >
              {selectable ? (
                <TableCell padding="checkbox">
                  <Checkbox
                    checked={rowId ? rowSelected : false}
                    onChange={(event) => {
                      if (rowSelected) {
                        onDeselectOne?.(event, row);
                      } else {
                        onSelectOne?.(event, row);
                      }
                    }}
                    onClick={(event) => {
                      if (onClick) {
                        event.stopPropagation();
                      }
                    }}
                  />
                </TableCell>
              ) : null}
              {columns.map((column) => (
                <TableCell
                  key={column.name + rowId}
                  sx={{
                    ...(column.align && { textAlign: column.align }),
                    ...column.cellSx,
                    ...(pageStickyRequested && { scrollMarginTop: PAGE_STICKY_TOP }),
                  }}
                >
                  {column.formatter ? column.formatter(row, index) : column.field ? row[column.field] : null}
                </TableCell>
              ))}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );

  if (!boundedScroll) {
    return table;
  }

  return (
    <Box
      data-scroll-container="true"
      data-sticky={stickyEnabled ? 'true' : 'false'}
      sx={{
        maxHeight: 'calc(100vh - 280px)',
        overflow: 'auto',
        overscrollBehavior: 'auto',
        width: '100%',
      }}
    >
      {table}
    </Box>
  );
}
