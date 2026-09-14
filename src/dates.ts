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
    };
  });
}
