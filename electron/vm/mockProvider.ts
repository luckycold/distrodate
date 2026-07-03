export type DateLaunchRequest = {
  distroId: string;
};

export type DateLaunchResult = {
  message: string;
};

export const launchMockDate = async ({ distroId }: DateLaunchRequest): Promise<DateLaunchResult> => {
  await new Promise((resolve) => setTimeout(resolve, 900));

  return {
    message: `Stage 1 mock: ${distroId} would now launch in VirtualBox. Rate the date while the host keeps the lights on.`,
  };
};
