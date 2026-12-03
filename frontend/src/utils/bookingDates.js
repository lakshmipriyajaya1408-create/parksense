export function getBookingDateOptions() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Array.from({ length: 3 }, (_, offset) => {
    const date = new Date(today);
    date.setDate(today.getDate() + offset);

    const relativeDay = offset === 0
      ? 'Today'
      : offset === 1
        ? 'Tomorrow'
        : date.toLocaleDateString('en-US', { weekday: 'long' });
    const month = date.toLocaleDateString('en-US', { month: 'short' });
    const formattedDate = `${date.getDate()} ${month} ${date.getFullYear()}`;
    const value = `${relativeDay} (${formattedDate})`;

    return { value, label: value };
  });
}
