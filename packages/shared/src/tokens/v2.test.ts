import { describe, expect, it } from 'vitest';
import { colors, palette } from './colors';
import { textStyles } from './typography';
import { v2Colors, v2FontFamilyByWeight, v2TextStyles } from './v2';

describe('v2 tokens', () => {
  it('match the colour table in docs/MOMENT_MOBILE_PLAN.md 3.1', () => {
    expect(v2Colors).toMatchObject({
      bg: '#F1F3F4',
      card: '#FFFFFF',
      dark: '#131617',
      lime: '#CFFF58',
      limeSoft: '#F2FFD0',
      muted: '#5D6061',
      mutedOnDark: '#CCCFD0',
      darkRaised: '#383B3C',
      orange: '#FE8A29',
      orangeSoft: '#FECEA9',
      orangeText: '#B15F1C',
    });
  });

  it('leave the original tokens untouched', () => {
    expect(colors.background).toBe(palette.white);
    expect(colors.backgroundMuted).toBe('#F6F6F6');
    expect(textStyles.h3).toMatchObject({ fontSize: 24, lineHeight: 1.5 });
  });

  it('use Figma sizes and a loaded Manrope weight', () => {
    expect(v2TextStyles.h1).toMatchObject({ fontSize: 32, lineHeight: 1.2, fontWeight: '700' });
    expect(v2TextStyles.h2).toMatchObject({ fontSize: 28, lineHeight: 1.2 });
    expect(v2TextStyles.body14Medium).toMatchObject({ fontSize: 14, lineHeight: 1.5, fontWeight: '500' });
    for (const s of Object.values(v2TextStyles)) expect(v2FontFamilyByWeight[s.fontWeight]).toMatch(/^Manrope_/);
  });
});
