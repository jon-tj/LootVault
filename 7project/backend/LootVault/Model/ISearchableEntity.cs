namespace LootVault.Model;

public interface ISearchableEntity
{
    string Name { get; }
    string Category { get; }
}

public enum SearchMatchRequirement
{
    All, Any
}

/// <summary>
/// Interface defining a searchable algorithm for entities.
/// </summary>
/// <typeparam name="T">Entity type implementing ISearchableEntity</typeparam>
public interface IEntitySearchAlgorithm<T> where T : ISearchableEntity
{
    IEnumerable<T> Search(IEnumerable<T> values, string nameQuery, string category, SearchMatchRequirement matchRequirement = SearchMatchRequirement.All);
}

/// <summary>
/// Default search algorithm implementation.
/// - Ignores case
/// - Ignores word order
/// - Supports optional category filtering
/// </summary>
/// <typeparam name="T">Entity type implementing ISearchableEntity</typeparam>
public class DefaultEntitySearchAlgorithm<T> : IEntitySearchAlgorithm<T> where T : ISearchableEntity
{
    public IEnumerable<T> Search(IEnumerable<T> values, string nameQuery, string category, SearchMatchRequirement matchRequirement = SearchMatchRequirement.All)
    {
        if (values == null) return Enumerable.Empty<T>();

        var searchWords = string.IsNullOrWhiteSpace(nameQuery) ? [] : nameQuery
                .Replace("-"," ")
                .ToLowerInvariant()
                .Split(' ', StringSplitOptions.RemoveEmptyEntries);

        return values.Where(entity =>
        {
            // Category filtering
            if (!string.IsNullOrWhiteSpace(category) &&
                !string.Equals(entity.Category, category, StringComparison.OrdinalIgnoreCase))
            {
                return false;
            }

            // No name query? Only filter by category
            if (searchWords.Length == 0) return true;

            var entityWords = entity.Name.ToLowerInvariant();

            // All search words must be present
            if (matchRequirement == SearchMatchRequirement.All)
                return searchWords.All(sw => entityWords.Contains(sw));
            else
                return searchWords.Any(sw => entityWords.Contains(sw));
        });
    }
}