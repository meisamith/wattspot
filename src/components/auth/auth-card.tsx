import { Logo } from "@/components/brand/logo";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Container } from "@/components/shared/container";

export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Container className="flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <Card className="ring-1 ring-foreground/10">
          <CardHeader className="px-6 pt-6 text-center sm:px-8 sm:pt-8">
            <CardTitle className="text-xl font-semibold sm:text-2xl">{title}</CardTitle>
            {description ? (
              <CardDescription className="text-balance">{description}</CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className="px-6 pb-6 sm:px-8 sm:pb-8">{children}</CardContent>
        </Card>
        {footer ? (
          <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>
        ) : null}
      </div>
    </Container>
  );
}
