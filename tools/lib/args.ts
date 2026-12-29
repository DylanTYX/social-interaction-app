/** Reads `--flag` and `--name=value` arguments. */

const args = process.argv.slice(2);

export function hasFlag(name: string): boolean {
  return args.includes(`--${name}`);
}

export function flagValue(name: string): string | undefined {
  return args.find((arg) => arg.startsWith(`--${name}=`))?.split("=")[1];
}
