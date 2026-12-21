import { linkTo } from '../router';
import { PageHeader } from '../components/Shell';

export function NotFound() {
  return (
    <div className="page narrow">
      <PageHeader title="Page not found" lede="This page does not exist. It may have been moved." />
      <a className="btn btn-primary" {...linkTo('/')}>
        Go to Today
      </a>
    </div>
  );
}
