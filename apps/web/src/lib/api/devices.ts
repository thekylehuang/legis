import type { Device } from '@legis/common';
import { fetchFromAPI } from './client';

export const getDevices = () => fetchFromAPI<Device[]>('devices');
