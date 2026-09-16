const locale = 'fr-FR';

function startOfDay(offset = 0) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date;
}

export function dashboardDate() {
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(startOfDay()).toUpperCase();
}

export function liveTime(date = new Date()) {
  return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date);
}

export function bookingDateOptions() {
  return [0, 1, 2].map((offset) => {
    const date = startOfDay(offset);
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(date);
    return {
      label: offset === 0 ? "Aujourd’hui" : offset === 1 ? 'Demain' : weekday.charAt(0).toUpperCase() + weekday.slice(1),
      dateText: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(date),
      isoDate: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
    };
  });
}

export function bookingStartIso(label: string, time: string) {
  const options = bookingDateOptions();
  const offset = Math.max(0, options.findIndex((item) => item.label === label));
  const date = startOfDay(offset);
  const [hour, minute] = time.split(':').map(Number);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+01:00`;
}

export function bookingDisplayDateTime(iso: string) {
  const value = new Date(iso);
  return {
    date: new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Tunis' }).format(value),
    time: new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Tunis' }).format(value),
  };
}
