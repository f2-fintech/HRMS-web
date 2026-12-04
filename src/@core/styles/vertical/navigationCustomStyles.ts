// MUI Imports
import type { Theme } from '@mui/material/styles'

// Util Imports
import { menuClasses, verticalNavClasses } from '@menu/utils/menuClasses'

const navigationCustomStyles = (theme: Theme) => {
  return {
    color: 'var(--mui-palette-text-primary)',
    zIndex: 'var(--drawer-z-index) !important',
    [`& .${verticalNavClasses.bgColorContainer}`]: {
      backgroundColor: 'var(--mui-palette-background-paper)',
      borderInlineEnd: '1px solid var(--mui-palette-divider)',
      boxShadow:
        theme.palette.mode === 'dark' ? '4px 0 24px rgba(0, 0, 0, 0.28)' : '2px 0 12px rgba(15, 23, 42, 0.04)'
    },
    [`& .${verticalNavClasses.header}`]: {
      paddingBlock: theme.spacing(3.5),
      paddingInline: theme.spacing(4, 3.5),
      borderBlockEnd: '1px solid var(--mui-palette-divider)',
      minBlockSize: '60px'
    },
    [`& .${verticalNavClasses.container}`]: {
      transition: 'none',
      borderColor: 'var(--mui-palette-divider)',
      [`& .${verticalNavClasses.toggled}`]: {
        boxShadow: 'var(--mui-customShadows-lg)'
      }
    },
    [`& .${menuClasses.root}`]: {
      paddingBlockStart: theme.spacing(2),
      paddingBlockEnd: theme.spacing(5),
      paddingInline: theme.spacing(3)
    },
    [`& .${verticalNavClasses.backdrop}`]: {
      backgroundColor: 'var(--backdrop-color)'
    }
  }
}

export default navigationCustomStyles
