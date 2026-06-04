import Layout from "@/layout";

export default async function RootLayout({ children, params }) {
  const { lng } = await params;
  return (
    <Layout lng={lng}>{children}</Layout>
  )
}
