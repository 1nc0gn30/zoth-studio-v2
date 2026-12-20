import React from 'react';
import { Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';

/**
 * Official Zoth logo component.
 * Uses the canonical SVG assets from /brand/ and adapts automatically to dark/light themes.
 */
export default function ZothLogo({
  variant = 'lockup', // 'lockup' | 'mark' | 'icon' | 'mono' | 'signal' | 'white' | 'black'
  height = 30,
  alt = 'Zoth',
  sx = {},
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  let src = isDark ? '/brand/zoth-light.svg' : '/brand/zoth-dark.svg';
  let aspectRatio = '456 / 100';

  if (variant === 'mark') {
    src = '/brand/zoth-mark.svg';
    aspectRatio = '1 / 1';
  } else if (variant === 'icon') {
    src = '/brand/zoth-icon.svg';
    aspectRatio = '1 / 1';
  } else if (variant === 'signal') {
    src = '/brand/zoth-mark-signal.svg';
    aspectRatio = '1 / 1';
  } else if (variant === 'mono') {
    src = '/brand/zoth-mono.svg';
    aspectRatio = '1 / 1';
  } else if (variant === 'white') {
    src = '/brand/zoth-white.svg';
  } else if (variant === 'black') {
    src = '/brand/zoth-black.svg';
  }

  if (variant === 'mono') {
    return (
      <Box
        component="svg"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={alt}
        viewBox="0 0 100 100"
        sx={{ height, width: height, display: 'block', flexShrink: 0, ...sx }}
      >
        <title>{alt}</title>
        <path fill="currentColor" d="M20 6H69L46 27H2ZM77 6H98V25L23 94H2V75ZM54 73H98L80 94H31Z" />
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={src}
      alt={alt}
      sx={{
        height,
        width: 'auto',
        aspectRatio,
        display: 'block',
        flexShrink: 0,
        objectFit: 'contain',
        ...sx,
      }}
    />
  );
}
