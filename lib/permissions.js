export const permissionKeys = ["merchantRead", "merchantWrite", "namingRead", "namingWrite", "contractRead", "settings"]

export function normalizePermissions(input = {}) {
  const merchantRead = Boolean(input.merchantRead)
  const merchantWrite = Boolean(input.merchantWrite) && merchantRead
  const namingRead = input.namingRead == null ? merchantRead : Boolean(input.namingRead)
  const namingWrite = (input.namingWrite == null ? merchantWrite : Boolean(input.namingWrite)) && namingRead
  return {
    merchantRead,
    merchantWrite,
    namingRead,
    namingWrite,
    contractRead: Boolean(input.contractRead),
    settings: Boolean(input.settings),
  }
}

export const fullPermissions = Object.freeze(normalizePermissions({
  merchantRead: true,
  merchantWrite: true,
  namingRead: true,
  namingWrite: true,
  contractRead: true,
  settings: true,
}))
