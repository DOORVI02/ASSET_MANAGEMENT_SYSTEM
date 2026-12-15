for (const file of [
  '01-development', '02-architecture', '03-data-model',
  '04-access', '05-lifecycles', '06-image-upload',
]) {
  await import(`./${file}.mjs`);
}
