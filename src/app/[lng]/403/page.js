"use client";

import Link from "next/link";
import { use } from "react";
import { Card, CardBody } from "reactstrap";

const Forbidden = ({ params }) => {
  const { lng } = use(params);

  return (
    <div className="d-flex align-items-center justify-content-center min-vh-100">
      <Card className="text-center p-4">
        <CardBody>
          <h3>Access denied</h3>
          <p className="text-muted">You do not have permission to access this page.</p>
          <Link className="btn btn-animation" href={`/${lng}/dashboard`}>
            Back to dashboard
          </Link>
        </CardBody>
      </Card>
    </div>
  );
};

export default Forbidden;
