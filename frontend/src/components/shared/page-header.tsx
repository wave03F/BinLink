interface PageHeaderProps {
  title: string;
  description?: string;
  count?: number;
  action?: React.ReactNode;
}

export function PageHeader({ title, description, count, action }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
        {description && <p className="text-sm text-gray-500 mt-0.5">{description}</p>}
        {count !== undefined && !description && (
          <p className="text-sm text-gray-500 mt-0.5">{count} total</p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
