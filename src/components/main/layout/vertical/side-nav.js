'use client';

import * as React from 'react';
import RouterLink from 'next/link';
import { usePathname } from 'next/navigation';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { ArrowSquareOut as ArrowSquareOutIcon } from '@phosphor-icons/react/dist/ssr/ArrowSquareOut';
import { CaretDoubleLeft as CaretDoubleLeftIcon } from '@phosphor-icons/react/dist/ssr/CaretDoubleLeft';
import { CaretDoubleRight as CaretDoubleRightIcon } from '@phosphor-icons/react/dist/ssr/CaretDoubleRight';
import { CaretDown as CaretDownIcon } from '@phosphor-icons/react/dist/ssr/CaretDown';
import { CaretRight as CaretRightIcon } from '@phosphor-icons/react/dist/ssr/CaretRight';

import { paths } from '@/paths';
import { isNavItemActive } from '@/lib/is-nav-item-active';
import { useSettings } from '@/hooks/use-settings';
import { useNavItemsState } from '@/hooks/use-nav-items-state';
import { Logo } from '@/components/core/logo';

import { hoistSingleLeafGroup } from '@/components/main/layout/hoist-single-leaf';

import { icons } from '../nav-icons';
import { NavVersionLine } from '../nav-version';
import { navColorStyles } from './styles';

const logoColors = {
  dark: { blend_in: 'light', discrete: 'light', evident: 'light' },
  light: { blend_in: 'dark', discrete: 'dark', evident: 'light' },
};

export function SideNav({
  animateWidth = false,
  collapsed = false,
  color = 'evident',
  items = [],
  onCollapsedChange = () => {},
}) {
  const pathname = usePathname();

  const {
    settings: { colorScheme = 'light' },
  } = useSettings();

  const styles = navColorStyles[colorScheme][color];
  const logoColor = logoColors[colorScheme][color];
  const collapseLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar';

  return (
    <Box
      sx={{
        ...styles,
        bgcolor: 'var(--SideNav-background)',
        borderRight: 'var(--SideNav-border)',
        color: 'var(--SideNav-color)',
        display: { xs: 'none', lg: 'flex' },
        flexDirection: 'column',
        height: '100%',
        left: 0,
        position: 'fixed',
        top: 0,
        width: 'var(--SideNav-width)',
        zIndex: 'var(--SideNav-zIndex)',
        ...(animateWidth
          ? {
              '@media (min-width: 1200px) and (prefers-reduced-motion: no-preference)': {
                transition: 'width 200ms ease',
              },
            }
          : {}),
      }}
    >
      <Stack spacing={collapsed ? 1 : 2} sx={{ p: collapsed ? 1.5 : 2, flexShrink: 0 }}>
        <Box
          sx={{
            alignItems: 'center',
            display: 'flex',
            flexDirection: collapsed ? 'column' : 'row',
            gap: 1,
            justifyContent: collapsed ? 'center' : 'space-between',
            position: 'relative',
            width: '100%',
          }}
        >
          <Box
            component={RouterLink}
            href={paths.home}
            sx={{
              alignItems: 'center',
              display: 'flex',
              flex: collapsed ? '0 0 auto' : '1 1 auto',
              justifyContent: 'center',
            }}
          >
            <Logo color={logoColor} height={collapsed ? 36 : 210} width={collapsed ? 36 : 210} />
          </Box>
          <Tooltip placement="right" title={collapseLabel}>
            <IconButton
              aria-expanded={!collapsed}
              aria-label={collapseLabel}
              onClick={() => {
                onCollapsedChange(!collapsed);
              }}
              size="small"
              sx={{
                color: 'var(--NavItem-color)',
                flexShrink: 0,
                ...(collapsed
                  ? {}
                  : {
                      position: 'absolute',
                      right: 0,
                      top: 0,
                    }),
              }}
            >
              {collapsed ? (
                <CaretDoubleRightIcon fontSize="var(--icon-fontSize-md)" />
              ) : (
                <CaretDoubleLeftIcon fontSize="var(--icon-fontSize-md)" />
              )}
            </IconButton>
          </Tooltip>
        </Box>
      </Stack>
      <Box
        aria-label="Main"
        component="nav"
        sx={{
          flex: '1 1 auto',
          overflowY: 'auto',
          p: collapsed ? 1 : 2,
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        {renderNavGroups({ collapsed, items, navThemeStyles: styles, pathname })}
      </Box>
      {collapsed ? null : <NavVersionLine />}
    </Box>
  );
}

function isFlatNavList(nodes) {
  return nodes.length > 0 && nodes.every((node) => node.href && (!node.items || node.items.length === 0));
}

function renderNavGroups({ collapsed, items, navThemeStyles, pathname }) {
  if (isFlatNavList(items)) {
    return (
      <Stack component="ul" spacing={1} sx={{ alignItems: collapsed ? 'center' : 'stretch', listStyle: 'none', m: 0, p: 0 }}>
        {renderNavItems({ collapsed, depth: 0, items, navThemeStyles, pathname })}
      </Stack>
    );
  }

  const children = items.reduce((acc, curr) => {
    const singleLeafSameTitle =
      curr.items?.length === 1 && curr.items[0]?.title === curr.title && !curr.items[0]?.items && Boolean(curr.items[0]?.href);

    acc.push(
      <Stack
        component="li"
        key={curr.key}
        spacing={1.5}
        sx={{ alignItems: collapsed ? 'center' : 'stretch', width: '100%' }}
      >
        {curr.title && !singleLeafSameTitle && !collapsed ? (
          <div>
            <Typography sx={{ color: 'var(--NavGroup-title-color)', fontSize: '0.875rem', fontWeight: 500 }}>
              {curr.title}
            </Typography>
          </div>
        ) : null}
        <div>{renderNavItems({ collapsed, depth: 0, items: curr.items, navThemeStyles, pathname })}</div>
      </Stack>
    );

    return acc;
  }, []);

  return (
    <Stack component="ul" spacing={2} sx={{ alignItems: collapsed ? 'center' : 'stretch', listStyle: 'none', m: 0, p: 0 }}>
      {children}
    </Stack>
  );
}

function renderNavItems({ collapsed, depth = 0, items = [], navThemeStyles, pathname }) {
  const children = items.reduce((acc, curr) => {
    const { items: childItems, key, ...item } = curr;
    const hoisted = hoistSingleLeafGroup(curr);
    if (hoisted) {
      const { key: hoistedKey, ...hoistedRest } = hoisted;
      acc.push(
        <NavItem
          collapsed={collapsed}
          depth={depth}
          forceOpen={false}
          itemKey={hoistedKey}
          key={hoistedKey}
          navThemeStyles={navThemeStyles}
          pathname={pathname}
          {...hoistedRest}
        />
      );
      return acc;
    }

    const forceOpen = Boolean(childItems);

    acc.push(
      <NavItem
        collapsed={collapsed}
        depth={depth}
        forceOpen={forceOpen}
        itemKey={key}
        key={key}
        navThemeStyles={navThemeStyles}
        nestedItems={childItems}
        pathname={pathname}
        {...item}
      >
        {childItems ? renderNavItems({ collapsed, depth: depth + 1, items: childItems, navThemeStyles, pathname }) : null}
      </NavItem>
    );

    return acc;
  }, []);

  return (
    <Stack
      component="ul"
      data-depth={depth}
      spacing={1}
      sx={{ alignItems: collapsed && depth === 0 ? 'center' : 'stretch', listStyle: 'none', m: 0, p: 0, width: '100%' }}
    >
      {children}
    </Stack>
  );
}

function flattenNavLinks(items = []) {
  return items.reduce((acc, curr) => {
    const hoisted = hoistSingleLeafGroup(curr);
    if (hoisted?.href) {
      acc.push(hoisted);
      return acc;
    }

    if (curr.href) {
      acc.push(curr);
    }

    if (curr.items?.length) {
      acc.push(...flattenNavLinks(curr.items));
    }

    return acc;
  }, []);
}

function NavItem({
  children,
  collapsed,
  depth,
  disabled,
  external,
  forceOpen = false,
  href,
  icon,
  itemKey,
  label,
  matcher,
  matchers,
  navThemeStyles,
  nestedItems,
  pathname,
  title,
}) {
  const [open, setOpen] = useNavItemsState(itemKey, forceOpen);
  const [flyoutAnchor, setFlyoutAnchor] = React.useState(null);
  const active = isNavItemActive({ disabled, external, href, matcher, matchers, pathname });
  const Icon = icon ? icons[icon] : null;
  const ExpandIcon = open ? CaretDownIcon : CaretRightIcon;
  const isBranch = children && !href;
  const showChildren = Boolean(children && open && !(collapsed && depth === 0));
  const flyoutOpen = Boolean(flyoutAnchor);
  const flyoutLinks = collapsed && depth === 0 && nestedItems?.length ? flattenNavLinks(nestedItems) : [];
  const showCollapsedFlyout = collapsed && depth === 0 && flyoutLinks.length > 0;

  const closeFlyout = () => {
    setFlyoutAnchor(null);
  };

  const itemSx = {
    alignItems: 'center',
    borderRadius: 1,
    color: 'var(--NavItem-color)',
    cursor: 'pointer',
    display: 'flex',
    flex: '0 0 auto',
    gap: 1,
    minHeight: 44,
    minWidth: 44,
    p: collapsed && depth === 0 ? '6px' : '6px 16px',
    position: 'relative',
    textDecoration: 'none',
    whiteSpace: 'nowrap',
    ...(collapsed && depth === 0 ? { justifyContent: 'center', width: 44 } : {}),
    ...(disabled && {
      bgcolor: 'var(--NavItem-disabled-background)',
      color: 'var(--NavItem-disabled-color)',
      cursor: 'not-allowed',
    }),
    ...(active && {
      bgcolor: 'var(--NavItem-active-background)',
      color: 'var(--NavItem-active-color)',
      ...(depth > 0 && {
        '&::before': {
          bgcolor: 'var(--NavItem-children-indicator)',
          borderRadius: '2px',
          content: '" "',
          height: '20px',
          left: '-14px',
          position: 'absolute',
          width: '3px',
        },
      }),
    }),
    ...(open && { color: 'var(--NavItem-open-color)' }),
    '&:hover': {
      ...(!disabled && !active && { bgcolor: 'var(--NavItem-hover-background)', color: 'var(--NavItem-hover-color)' }),
    },
  };

  const iconNode = Icon ? (
    <Icon
      fill={active ? 'var(--NavItem-icon-active-color)' : 'var(--NavItem-icon-color)'}
      fontSize="var(--icon-fontSize-md)"
      weight={forceOpen || active ? 'fill' : undefined}
    />
  ) : null;

  let row = null;

  if (showCollapsedFlyout) {
    row = (
      <Box
        aria-expanded={flyoutOpen}
        aria-haspopup="menu"
        aria-label={title}
        onClick={(event) => {
          setFlyoutAnchor(event.currentTarget);
        }}
        onKeyUp={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            setFlyoutAnchor(event.currentTarget);
          }
        }}
        role="button"
        sx={itemSx}
        tabIndex={0}
      >
        <Box sx={{ alignItems: 'center', display: 'flex', justifyContent: 'center', flex: '0 0 auto' }}>{iconNode}</Box>
      </Box>
    );
  } else if (isBranch) {
    row = (
      <Box
        {...{
          onClick: () => {
            setOpen(!open);
          },
          onKeyUp: (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              setOpen(!open);
            }
          },
          role: 'button',
        }}
        sx={itemSx}
        tabIndex={0}
      >
        <Box sx={{ alignItems: 'center', display: 'flex', justifyContent: 'center', flex: '0 0 auto' }}>{iconNode}</Box>
        {collapsed && depth === 0 ? null : (
          <>
            <Box sx={{ flex: '1 1 auto' }}>
              <Typography
                component="span"
                sx={{ color: 'inherit', fontSize: '0.875rem', fontWeight: 500, lineHeight: '28px' }}
              >
                {title}
              </Typography>
            </Box>
            {label ? <Chip color="primary" label={label} size="small" /> : null}
            <Box sx={{ alignItems: 'center', display: 'flex', flex: '0 0 auto' }}>
              <ExpandIcon color="var(--NavItem-expand-color)" fontSize="var(--icon-fontSize-sm)" />
            </Box>
          </>
        )}
      </Box>
    );
  } else {
    row = (
      <Box
        {...(href
          ? {
              component: external ? 'a' : RouterLink,
              href,
              target: external ? '_blank' : undefined,
              rel: external ? 'noreferrer' : undefined,
              ...(active ? { 'aria-current': 'page' } : {}),
              ...(collapsed && depth === 0 ? { 'aria-label': title } : {}),
            }
          : { role: 'button' })}
        sx={itemSx}
        tabIndex={0}
      >
        <Box sx={{ alignItems: 'center', display: 'flex', justifyContent: 'center', flex: '0 0 auto' }}>{iconNode}</Box>
        {collapsed && depth === 0 ? null : (
          <>
            <Box sx={{ flex: '1 1 auto' }}>
              <Typography
                component="span"
                sx={{ color: 'inherit', fontSize: '0.875rem', fontWeight: 500, lineHeight: '28px' }}
              >
                {title}
              </Typography>
            </Box>
            {label ? <Chip color="primary" label={label} size="small" /> : null}
            {external ? (
              <Box sx={{ alignItems: 'center', display: 'flex', flex: '0 0 auto' }}>
                <ArrowSquareOutIcon color="var(--NavItem-icon-color)" fontSize="var(--icon-fontSize-sm)" />
              </Box>
            ) : null}
          </>
        )}
      </Box>
    );
  }

  const wrappedRow =
    collapsed && depth === 0 ? (
      <Tooltip arrow placement="right" title={title}>
        {row}
      </Tooltip>
    ) : (
      row
    );

  return (
    <Box component="li" data-depth={depth} sx={{ userSelect: 'none', width: collapsed && depth === 0 ? 'auto' : '100%' }}>
      {wrappedRow}
      {showCollapsedFlyout ? (
        <Menu
          anchorEl={flyoutAnchor}
          anchorOrigin={{ horizontal: 'right', vertical: 'top' }}
          onClose={closeFlyout}
          open={flyoutOpen}
          slotProps={{
            paper: {
              sx: {
                ...navThemeStyles,
                bgcolor: 'var(--SideNav-background)',
                border: 'var(--SideNav-border)',
                color: 'var(--SideNav-color)',
                minWidth: 200,
                ml: 1.5,
              },
            },
          }}
          transformOrigin={{ horizontal: 'left', vertical: 'top' }}
        >
          {flyoutLinks.map((link) => {
            const linkActive = isNavItemActive({
              disabled: link.disabled,
              external: link.external,
              href: link.href,
              matcher: link.matcher,
              matchers: link.matchers,
              pathname,
            });

            return (
              <MenuItem
                component={link.external ? 'a' : RouterLink}
                href={link.href}
                key={link.key}
                onClick={closeFlyout}
                rel={link.external ? 'noreferrer' : undefined}
                selected={linkActive}
                sx={{
                  ...(linkActive && {
                    bgcolor: 'var(--NavItem-active-background)',
                    color: 'var(--NavItem-active-color)',
                  }),
                }}
                target={link.external ? '_blank' : undefined}
              >
                {link.title}
              </MenuItem>
            );
          })}
        </Menu>
      ) : null}
      {showChildren ? (
        <Box sx={{ pl: '24px' }}>
          <Box sx={{ borderLeft: '1px solid var(--NavItem-children-border)', pl: '12px' }}>{children}</Box>
        </Box>
      ) : null}
    </Box>
  );
}