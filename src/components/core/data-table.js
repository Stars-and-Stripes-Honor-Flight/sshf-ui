'use client';

import * as React from 'react';
import Checkbox from '@mui/material/Checkbox';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';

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
  stickyHeader = false,
  uniqueRowId,
  renderRowDivider,
  ...props
}) {
  const selectedSome = (selected?.size ?? 0) > 0 && (selected?.size ?? 0) < rows.length;
  const selectedAll = rows.length > 0 && selected?.size === rows.length;

  return (
    <Table {...props}>
      <TableHead sx={{ ...(hideHead && { visibility: 'collapse', '--TableCell-borderWidth': 0 }) }}>
        <TableRow>
          {selectable ? (
            <TableCell
              padding="checkbox"
              sx={{
                width: '40px',
                minWidth: '40px',
                maxWidth: '40px',
                ...(stickyHeader && {
                  position: 'sticky',
                  top: 0,
                  zIndex: 2,
                  backgroundColor: 'background.paper',
                }),
              }}
            >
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
          {columns.map((column) => (
            <TableCell
              key={column.name}
              sx={{
                width: column.width,
                minWidth: column.width,
                maxWidth: column.width,
                ...(stickyHeader && {
                  position: 'sticky',
                  top: 0,
                  zIndex: 2,
                  backgroundColor: 'background.paper',
                  borderBottom: 1,
                  borderColor: 'divider',
                }),
                ...(column.align && { textAlign: column.align }),
              }}
            >
              {column.hideName ? null : column.name}
            </TableCell>
          ))}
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
                }) 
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
                <TableCell key={column.name + rowId} sx={{ ...(column.align && { textAlign: column.align }) }}>
                  {column.formatter ? column.formatter(row, index) : column.field ? row[column.field] : null}
                </TableCell>
              ))}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
