// MUI Imports
import type { Theme } from '@mui/material/styles'

// Type Imports
import type { MenuItemStyles } from '@menu/types'

// Util Imports
import { menuClasses } from '@menu/utils/menuClasses'

const menuItemStyles = (theme: Theme): MenuItemStyles => {
  return {
    root: {
      marginBlockStart: theme.spacing(1),
      [`&.${menuClasses.subMenuRoot}.${menuClasses.open} > .${menuClasses.button}, &.${menuClasses.subMenuRoot} > .${menuClasses.button}.${menuClasses.active}`]:
      {
        backgroundColor:
          theme.palette.mode === 'dark' ? 'rgba(99, 102, 241, 0.14) !important' : 'rgba(59, 47, 217, 0.08) !important'
      },
      [`&.${menuClasses.disabled} > .${menuClasses.button}`]: {
        color: 'var(--mui-palette-text-disabled)',
        [`& .${menuClasses.icon}`]: {
          color: 'inherit'
        }
      },
      [`&:not(.${menuClasses.subMenuRoot}) > .${menuClasses.button}.${menuClasses.active}`]: {
        color: '#FFFFFF',
        background: 'linear-gradient(135deg, #272178 0%, #3B2FD9 100%)',
        boxShadow: '0 4px 12px rgba(59, 47, 217, 0.26)',
        [`& .${menuClasses.icon}`]: {
          color: 'inherit'
        }
      }
    },
    button: ({ active }) => ({
      paddingBlock: theme.spacing(2),
      '&:has(.MuiChip-root)': {
        paddingBlock: theme.spacing(1.75)
      },
      paddingInlineStart: theme.spacing(3),
      paddingInlineEnd: theme.spacing(3),
      borderRadius: '10px',
      fontSize: '0.86rem',
      fontWeight: active ? 600 : 500,
      transition: 'background-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease',
      ...(!active && {
        '&:hover, &:focus-visible': {
          backgroundColor:
            theme.palette.mode === 'dark' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(59, 47, 217, 0.07)',
          color: 'var(--mui-palette-primary-main)',
          [`& .${menuClasses.icon}`]: {
            color: 'var(--mui-palette-primary-main)'
          }
        },
        '&[aria-expanded="true"]': {
          backgroundColor:
            theme.palette.mode === 'dark' ? 'rgba(99, 102, 241, 0.12)' : 'rgba(59, 47, 217, 0.08)'
        }
      })
    }),
    icon: ({ level }) => ({
      ...(level === 0 && {
        fontSize: '1.22rem',
        marginInlineEnd: theme.spacing(2.5),
        color: 'var(--mui-palette-text-secondary)',
        transition: 'color 0.18s ease'
      }),
      ...(level > 0 && {
        fontSize: '0.75rem',
        color: 'var(--mui-palette-text-secondary)',
        marginInlineEnd: theme.spacing(3.5)
      }),
      ...(level === 1 && {
        marginInlineStart: theme.spacing(1.5)
      }),
      ...(level > 1 && {
        marginInlineStart: theme.spacing(1.5 + 2.5 * (level - 1))
      }),
      '& > i, & > svg': {
        fontSize: 'inherit'
      }
    }),
    prefix: {
      marginInlineEnd: theme.spacing(2)
    },
    suffix: {
      marginInlineStart: theme.spacing(2)
    },
    subMenuExpandIcon: {
      fontSize: '1.375rem',
      marginInlineStart: theme.spacing(2),
      '& i, & svg': {
        fontSize: 'inherit'
      }
    },
    subMenuContent: {
      backgroundColor: 'transparent'
    }
  }
}

export default menuItemStyles
