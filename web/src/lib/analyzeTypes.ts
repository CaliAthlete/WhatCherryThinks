export type SampleMessage = {
  ts: string;
  author: string;
  content: string;
};

export type SamplePayload = {
  first: SampleMessage[];
  busiestWeek: SampleMessage[];
  last: SampleMessage[];
  totalMessages: number;
  windowNote: string;
};
