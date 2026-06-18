export const DATA_VERSION = 5;

export function member(stageName, name, position, birthday, nationality = "South Korean") {
  return {
    stageName,
    name,
    position,
    birthday,
    nationality,
  };
}
