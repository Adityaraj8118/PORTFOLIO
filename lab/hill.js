function hillHeight(name) {
  let h = 0;
  for (const byte of new TextEncoder().encode(name)) {
    h = (h * 31 + byte) % 997;
  }
  return 40 + (h % 60);
}

for (const name of process.argv.slice(2)) {
  console.log(name, hillHeight(name));
}
