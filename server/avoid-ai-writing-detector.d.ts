declare module "avoid-ai-writing-detector" {
  interface DetectorIssue {
    type: string;
    text: string;
    severity: string;
    suggestion?: string | null;
    index?: number;
  }
  interface DetectorResult {
    score: number;
    label: string;
    issues: DetectorIssue[];
  }
  const AIDetector: {
    analyzeText(
      text: string,
      options?: { contextMode?: "general" | "technical" | "marketing" | "personal"; destination?: string }
    ): DetectorResult;
  };
  export default AIDetector;
}
