/** Pages come with their default view, and only fetch the rest once somebody changes a filter */
export function filtered<File>(first: () => File, rest: () => Promise<File>) {
  let year = $state('all');
  let kind = $state('all');
  let full = $state.raw<File>();
  let failed = $state(false);
  const changed = $derived(year !== 'all' || kind !== 'all');

  $effect(() => {
    if (!changed || full) return;
    failed = false;
    rest().then(
      (file) => (full = file),
      () => (failed = true)
    );
  });

  return {
    get year() {
      return year;
    },
    set year(value) {
      year = value;
    },
    get kind() {
      return kind;
    },
    set kind(value) {
      kind = value;
    },
    get file() {
      return full ?? first();
    },
    get waiting() {
      return changed && !full;
    },
    get failed() {
      return failed;
    }
  };
}
