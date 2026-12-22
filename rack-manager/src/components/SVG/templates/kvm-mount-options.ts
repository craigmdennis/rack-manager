import type { MountChoice } from '../../../types';

/** Template id of the KVM mount, the one drawing that reads `device.mount`. Drawn by ./kvm-mount.tsx. */
export const KVM_MOUNT_ID = 'kvm-mount';

/** What the wide bay can hold. To add one: a line here and a drawing in ./kvm-mount.tsx. */
export const MOUNT_BAYS: Record<string, string> = { nuc: 'Intel NUC' };

/** What the KVM position can hold. To add one: a line here and a face in ./kvm-mount.tsx. */
export const MOUNT_KVMS: Record<string, string> = {
  jetkvm: 'JetKVM',
  unifi: 'UniFi Remote KVM',
  nanokvm: 'Sipeed NanoKVM Pro',
};

export const DEFAULT_MOUNT: MountChoice = { bay: 'nuc', kvm: 'jetkvm' };

/** Template ids from before the mount had choices, and what each one drew. */
export const OLD_MOUNT_IDS: Record<string, MountChoice> = {
  'jetkvm-mount': { bay: 'nuc', kvm: 'jetkvm' },
  'unifi-kvm-mount': { bay: 'nuc', kvm: 'unifi' },
};
