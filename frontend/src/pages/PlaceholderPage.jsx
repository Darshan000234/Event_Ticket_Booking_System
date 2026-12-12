import EmptyState from "../components/ui/EmptyState";

export default function PlaceholderPage({
    title,
    description,
    feature,
    message
}) {
    return (
        <section>
            <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                    {title}
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
                    {description}
                </p>
            </div>

            <EmptyState
                title={feature}
                description={message}
            />
        </section>
    );
}