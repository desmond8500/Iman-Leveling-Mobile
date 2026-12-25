import { mount } from '@vue/test-utils';
import PrayerMosaic from '@/components/PrayerMosaic.vue';
import { PRAYER_ICONS } from '@/components/prayerIcons';
import { PRAYERS } from '@/data/prayers';

const prayers = (...done: string[]) => PRAYERS.map((p) => ({ id: p.id, name: p.name, done: done.includes(p.id) }));

describe('mosaïque du jour', () => {
  it('chaque prière a sa propre icône', () => {
    expect(new Set(PRAYERS.map((p) => PRAYER_ICONS[p.id])).size).toBe(5);
  });
  it('pose une pièce par prière cochée et anime la dernière seulement', async () => {
    const w = mount(PrayerMosaic, { props: { prayers: prayers('fajr'), day: '2026-12-25', current: 'dhuhr' } });
    expect(w.findAll('.piece')).toHaveLength(5);
    expect(w.find('.count').text()).toBe('1 / 5');
    expect(w.findAll('.drop')).toHaveLength(0);
    await w.setProps({ prayers: prayers('fajr', 'dhuhr'), current: 'asr' });
    expect(w.findAll('.piece.done')).toHaveLength(2);
    expect(w.findAll('.drop')).toHaveLength(1);
    expect(w.findAll('.piece.current')).toHaveLength(1);
    // Changer de jour ne rejoue pas l'animation.
    await w.setProps({ prayers: prayers('fajr', 'dhuhr', 'asr'), day: '2026-12-24' });
    expect(w.findAll('.drop')).toHaveLength(0);
  });
  it('la journée complète remplace le compteur par une coche', () => {
    const w = mount(PrayerMosaic, { props: { prayers: prayers(...PRAYERS.map((p) => p.id)), day: '2026-12-25' } });
    expect(w.find('.tick').exists()).toBe(true);
    expect(w.find('.count').exists()).toBe(false);
  });
});
