/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  query Me {\n    me {\n      id\n      name\n      emailAddress\n      role\n      initials\n      mustChangePassword\n    }\n  }\n": typeof types.MeDocument,
    "\n  mutation SignOut {\n    signOut {\n      success\n    }\n  }\n": typeof types.SignOutDocument,
    "\n  query Batches {\n    batches: recipes(kind: BATCH) {\n      ...BatchListItem\n    }\n    preps: recipes(kind: PREP) {\n      ...BatchListItem\n    }\n  }\n\n  fragment BatchListItem on Recipe {\n    id\n    slug\n    name\n    status\n    builds {\n      id\n      yieldCount\n    }\n    usedIn {\n      id\n      name\n    }\n  }\n": typeof types.BatchesDocument,
    "\n  query Book($search: String) {\n    cocktails: recipes(kind: COCKTAIL, search: $search) {\n      id\n      slug\n      name\n      section\n      status\n      baseSpirit\n      description\n      priceCents\n      volumeOz\n      builds {\n        id\n        kind\n        style\n        glass\n        ice\n      }\n    }\n    batches: recipes(kind: BATCH) {\n      id\n      slug\n      name\n    }\n  }\n": typeof types.BookDocument,
    "\n  mutation SignIn($emailAddress: String!, $password: String!, $rememberMe: Boolean) {\n    signIn(emailAddress: $emailAddress, password: $password, rememberMe: $rememberMe) {\n      user {\n        id\n        mustChangePassword\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n": typeof types.SignInDocument,
    "\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      user {\n        id\n        mustChangePassword\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n": typeof types.ChangePasswordDocument,
    "\n  query Count($id: ID!) {\n    count(id: $id) {\n      id\n      label\n      status\n      entries {\n        id\n        previous\n        quantity\n        item {\n          id\n          name\n          category\n          location\n          unit\n          par\n        }\n      }\n    }\n  }\n": typeof types.CountDocument,
    "\n  mutation SaveCountEntries($countId: ID!, $entries: [CountEntryInput!]!) {\n    saveCountEntries(countId: $countId, entries: $entries) {\n      entries {\n        id\n        quantity\n      }\n      errors {\n        message\n      }\n    }\n  }\n": typeof types.SaveCountEntriesDocument,
    "\n  mutation SubmitCount($countId: ID!) {\n    submitCount(countId: $countId) {\n      count {\n        id\n        status\n      }\n      errors {\n        message\n      }\n    }\n  }\n": typeof types.SubmitCountDocument,
    "\n  query CountStart {\n    countLocations\n    counts(status: OPEN) {\n      id\n      location\n      label\n      countedCount\n      totalCount\n      createdAt\n      user {\n        id\n        name\n      }\n    }\n  }\n": typeof types.CountStartDocument,
    "\n  mutation StartCount($location: String) {\n    startCount(location: $location) {\n      resumed\n      count {\n        id\n      }\n      errors {\n        message\n      }\n    }\n  }\n": typeof types.StartCountDocument,
    "\n  query Inventory($category: InventoryCategory, $search: String) {\n    inventoryItems(category: $category, search: $search) {\n      ...InventoryItemFields\n    }\n    inventorySummary {\n      belowParCount\n      openCountsCount\n      lastCount {\n        id\n        submittedAt\n        user {\n          id\n          name\n        }\n      }\n    }\n  }\n\n  fragment InventoryItemFields on InventoryItem {\n    id\n    name\n    category\n    unit\n    par\n    onHand\n    location\n    vendor\n    belowPar\n    recipe {\n      id\n      name\n    }\n  }\n": typeof types.InventoryDocument,
    "\n  query LinkableRecipes {\n    batches: recipes(kind: BATCH) {\n      id\n      name\n    }\n    preps: recipes(kind: PREP) {\n      id\n      name\n    }\n  }\n": typeof types.LinkableRecipesDocument,
    "\n  mutation CreateInventoryItem($input: InventoryItemInput!) {\n    createInventoryItem(input: $input) {\n      inventoryItem {\n        ...InventoryItemFields\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n": typeof types.CreateInventoryItemDocument,
    "\n  mutation UpdateInventoryItem($id: ID!, $input: InventoryItemInput!) {\n    updateInventoryItem(id: $id, input: $input) {\n      inventoryItem {\n        ...InventoryItemFields\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n": typeof types.UpdateInventoryItemDocument,
    "\n  mutation ArchiveInventoryItem($id: ID!) {\n    archiveInventoryItem(id: $id) {\n      inventoryItem {\n        id\n        archived\n      }\n      errors {\n        message\n      }\n    }\n  }\n": typeof types.ArchiveInventoryItemDocument,
    "\n  query OrderSheet {\n    orderSheet {\n      vendor\n      lines {\n        suggestedOrder\n        item {\n          id\n          name\n          unit\n          par\n          onHand\n        }\n      }\n    }\n  }\n": typeof types.OrderSheetDocument,
    "\n  query Recipe($slug: String!) {\n    recipe(slug: $slug) {\n      id\n      slug\n      name\n      kind\n      section\n      status\n      baseSpirit\n      description\n      priceCents\n      volumeOz\n      shelfLife\n      builds {\n        id\n        kind\n        label\n        yieldCount\n        style\n        glass\n        ice\n        garnish\n        instructions\n        notes\n        lines {\n          id\n          quantity\n          heavy\n          unit\n          ingredient\n          note\n          linkedRecipe {\n            id\n            slug\n            name\n            kind\n          }\n        }\n      }\n      usedIn {\n        id\n        slug\n        name\n      }\n      linkedRecipes {\n        id\n        slug\n        name\n        kind\n        shelfLife\n        builds {\n          id\n          label\n          yieldCount\n          instructions\n          lines {\n            id\n            quantity\n            heavy\n            unit\n            ingredient\n            note\n          }\n        }\n      }\n    }\n  }\n": typeof types.RecipeDocument,
    "\n  query RecipeStaff($slug: String!) {\n    recipe(slug: $slug) {\n      id\n      updatedAt\n      updatedBy {\n        id\n        name\n      }\n      inventoryItems {\n        id\n        name\n        location\n      }\n      inventoryItem {\n        id\n        par\n        onHand\n        unit\n      }\n    }\n  }\n": typeof types.RecipeStaffDocument,
};
const documents: Documents = {
    "\n  query Me {\n    me {\n      id\n      name\n      emailAddress\n      role\n      initials\n      mustChangePassword\n    }\n  }\n": types.MeDocument,
    "\n  mutation SignOut {\n    signOut {\n      success\n    }\n  }\n": types.SignOutDocument,
    "\n  query Batches {\n    batches: recipes(kind: BATCH) {\n      ...BatchListItem\n    }\n    preps: recipes(kind: PREP) {\n      ...BatchListItem\n    }\n  }\n\n  fragment BatchListItem on Recipe {\n    id\n    slug\n    name\n    status\n    builds {\n      id\n      yieldCount\n    }\n    usedIn {\n      id\n      name\n    }\n  }\n": types.BatchesDocument,
    "\n  query Book($search: String) {\n    cocktails: recipes(kind: COCKTAIL, search: $search) {\n      id\n      slug\n      name\n      section\n      status\n      baseSpirit\n      description\n      priceCents\n      volumeOz\n      builds {\n        id\n        kind\n        style\n        glass\n        ice\n      }\n    }\n    batches: recipes(kind: BATCH) {\n      id\n      slug\n      name\n    }\n  }\n": types.BookDocument,
    "\n  mutation SignIn($emailAddress: String!, $password: String!, $rememberMe: Boolean) {\n    signIn(emailAddress: $emailAddress, password: $password, rememberMe: $rememberMe) {\n      user {\n        id\n        mustChangePassword\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n": types.SignInDocument,
    "\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      user {\n        id\n        mustChangePassword\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n": types.ChangePasswordDocument,
    "\n  query Count($id: ID!) {\n    count(id: $id) {\n      id\n      label\n      status\n      entries {\n        id\n        previous\n        quantity\n        item {\n          id\n          name\n          category\n          location\n          unit\n          par\n        }\n      }\n    }\n  }\n": types.CountDocument,
    "\n  mutation SaveCountEntries($countId: ID!, $entries: [CountEntryInput!]!) {\n    saveCountEntries(countId: $countId, entries: $entries) {\n      entries {\n        id\n        quantity\n      }\n      errors {\n        message\n      }\n    }\n  }\n": types.SaveCountEntriesDocument,
    "\n  mutation SubmitCount($countId: ID!) {\n    submitCount(countId: $countId) {\n      count {\n        id\n        status\n      }\n      errors {\n        message\n      }\n    }\n  }\n": types.SubmitCountDocument,
    "\n  query CountStart {\n    countLocations\n    counts(status: OPEN) {\n      id\n      location\n      label\n      countedCount\n      totalCount\n      createdAt\n      user {\n        id\n        name\n      }\n    }\n  }\n": types.CountStartDocument,
    "\n  mutation StartCount($location: String) {\n    startCount(location: $location) {\n      resumed\n      count {\n        id\n      }\n      errors {\n        message\n      }\n    }\n  }\n": types.StartCountDocument,
    "\n  query Inventory($category: InventoryCategory, $search: String) {\n    inventoryItems(category: $category, search: $search) {\n      ...InventoryItemFields\n    }\n    inventorySummary {\n      belowParCount\n      openCountsCount\n      lastCount {\n        id\n        submittedAt\n        user {\n          id\n          name\n        }\n      }\n    }\n  }\n\n  fragment InventoryItemFields on InventoryItem {\n    id\n    name\n    category\n    unit\n    par\n    onHand\n    location\n    vendor\n    belowPar\n    recipe {\n      id\n      name\n    }\n  }\n": types.InventoryDocument,
    "\n  query LinkableRecipes {\n    batches: recipes(kind: BATCH) {\n      id\n      name\n    }\n    preps: recipes(kind: PREP) {\n      id\n      name\n    }\n  }\n": types.LinkableRecipesDocument,
    "\n  mutation CreateInventoryItem($input: InventoryItemInput!) {\n    createInventoryItem(input: $input) {\n      inventoryItem {\n        ...InventoryItemFields\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n": types.CreateInventoryItemDocument,
    "\n  mutation UpdateInventoryItem($id: ID!, $input: InventoryItemInput!) {\n    updateInventoryItem(id: $id, input: $input) {\n      inventoryItem {\n        ...InventoryItemFields\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n": types.UpdateInventoryItemDocument,
    "\n  mutation ArchiveInventoryItem($id: ID!) {\n    archiveInventoryItem(id: $id) {\n      inventoryItem {\n        id\n        archived\n      }\n      errors {\n        message\n      }\n    }\n  }\n": types.ArchiveInventoryItemDocument,
    "\n  query OrderSheet {\n    orderSheet {\n      vendor\n      lines {\n        suggestedOrder\n        item {\n          id\n          name\n          unit\n          par\n          onHand\n        }\n      }\n    }\n  }\n": types.OrderSheetDocument,
    "\n  query Recipe($slug: String!) {\n    recipe(slug: $slug) {\n      id\n      slug\n      name\n      kind\n      section\n      status\n      baseSpirit\n      description\n      priceCents\n      volumeOz\n      shelfLife\n      builds {\n        id\n        kind\n        label\n        yieldCount\n        style\n        glass\n        ice\n        garnish\n        instructions\n        notes\n        lines {\n          id\n          quantity\n          heavy\n          unit\n          ingredient\n          note\n          linkedRecipe {\n            id\n            slug\n            name\n            kind\n          }\n        }\n      }\n      usedIn {\n        id\n        slug\n        name\n      }\n      linkedRecipes {\n        id\n        slug\n        name\n        kind\n        shelfLife\n        builds {\n          id\n          label\n          yieldCount\n          instructions\n          lines {\n            id\n            quantity\n            heavy\n            unit\n            ingredient\n            note\n          }\n        }\n      }\n    }\n  }\n": types.RecipeDocument,
    "\n  query RecipeStaff($slug: String!) {\n    recipe(slug: $slug) {\n      id\n      updatedAt\n      updatedBy {\n        id\n        name\n      }\n      inventoryItems {\n        id\n        name\n        location\n      }\n      inventoryItem {\n        id\n        par\n        onHand\n        unit\n      }\n    }\n  }\n": types.RecipeStaffDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Me {\n    me {\n      id\n      name\n      emailAddress\n      role\n      initials\n      mustChangePassword\n    }\n  }\n"): (typeof documents)["\n  query Me {\n    me {\n      id\n      name\n      emailAddress\n      role\n      initials\n      mustChangePassword\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SignOut {\n    signOut {\n      success\n    }\n  }\n"): (typeof documents)["\n  mutation SignOut {\n    signOut {\n      success\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Batches {\n    batches: recipes(kind: BATCH) {\n      ...BatchListItem\n    }\n    preps: recipes(kind: PREP) {\n      ...BatchListItem\n    }\n  }\n\n  fragment BatchListItem on Recipe {\n    id\n    slug\n    name\n    status\n    builds {\n      id\n      yieldCount\n    }\n    usedIn {\n      id\n      name\n    }\n  }\n"): (typeof documents)["\n  query Batches {\n    batches: recipes(kind: BATCH) {\n      ...BatchListItem\n    }\n    preps: recipes(kind: PREP) {\n      ...BatchListItem\n    }\n  }\n\n  fragment BatchListItem on Recipe {\n    id\n    slug\n    name\n    status\n    builds {\n      id\n      yieldCount\n    }\n    usedIn {\n      id\n      name\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Book($search: String) {\n    cocktails: recipes(kind: COCKTAIL, search: $search) {\n      id\n      slug\n      name\n      section\n      status\n      baseSpirit\n      description\n      priceCents\n      volumeOz\n      builds {\n        id\n        kind\n        style\n        glass\n        ice\n      }\n    }\n    batches: recipes(kind: BATCH) {\n      id\n      slug\n      name\n    }\n  }\n"): (typeof documents)["\n  query Book($search: String) {\n    cocktails: recipes(kind: COCKTAIL, search: $search) {\n      id\n      slug\n      name\n      section\n      status\n      baseSpirit\n      description\n      priceCents\n      volumeOz\n      builds {\n        id\n        kind\n        style\n        glass\n        ice\n      }\n    }\n    batches: recipes(kind: BATCH) {\n      id\n      slug\n      name\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SignIn($emailAddress: String!, $password: String!, $rememberMe: Boolean) {\n    signIn(emailAddress: $emailAddress, password: $password, rememberMe: $rememberMe) {\n      user {\n        id\n        mustChangePassword\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation SignIn($emailAddress: String!, $password: String!, $rememberMe: Boolean) {\n    signIn(emailAddress: $emailAddress, password: $password, rememberMe: $rememberMe) {\n      user {\n        id\n        mustChangePassword\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      user {\n        id\n        mustChangePassword\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      user {\n        id\n        mustChangePassword\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Count($id: ID!) {\n    count(id: $id) {\n      id\n      label\n      status\n      entries {\n        id\n        previous\n        quantity\n        item {\n          id\n          name\n          category\n          location\n          unit\n          par\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query Count($id: ID!) {\n    count(id: $id) {\n      id\n      label\n      status\n      entries {\n        id\n        previous\n        quantity\n        item {\n          id\n          name\n          category\n          location\n          unit\n          par\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SaveCountEntries($countId: ID!, $entries: [CountEntryInput!]!) {\n    saveCountEntries(countId: $countId, entries: $entries) {\n      entries {\n        id\n        quantity\n      }\n      errors {\n        message\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation SaveCountEntries($countId: ID!, $entries: [CountEntryInput!]!) {\n    saveCountEntries(countId: $countId, entries: $entries) {\n      entries {\n        id\n        quantity\n      }\n      errors {\n        message\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SubmitCount($countId: ID!) {\n    submitCount(countId: $countId) {\n      count {\n        id\n        status\n      }\n      errors {\n        message\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation SubmitCount($countId: ID!) {\n    submitCount(countId: $countId) {\n      count {\n        id\n        status\n      }\n      errors {\n        message\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query CountStart {\n    countLocations\n    counts(status: OPEN) {\n      id\n      location\n      label\n      countedCount\n      totalCount\n      createdAt\n      user {\n        id\n        name\n      }\n    }\n  }\n"): (typeof documents)["\n  query CountStart {\n    countLocations\n    counts(status: OPEN) {\n      id\n      location\n      label\n      countedCount\n      totalCount\n      createdAt\n      user {\n        id\n        name\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation StartCount($location: String) {\n    startCount(location: $location) {\n      resumed\n      count {\n        id\n      }\n      errors {\n        message\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation StartCount($location: String) {\n    startCount(location: $location) {\n      resumed\n      count {\n        id\n      }\n      errors {\n        message\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Inventory($category: InventoryCategory, $search: String) {\n    inventoryItems(category: $category, search: $search) {\n      ...InventoryItemFields\n    }\n    inventorySummary {\n      belowParCount\n      openCountsCount\n      lastCount {\n        id\n        submittedAt\n        user {\n          id\n          name\n        }\n      }\n    }\n  }\n\n  fragment InventoryItemFields on InventoryItem {\n    id\n    name\n    category\n    unit\n    par\n    onHand\n    location\n    vendor\n    belowPar\n    recipe {\n      id\n      name\n    }\n  }\n"): (typeof documents)["\n  query Inventory($category: InventoryCategory, $search: String) {\n    inventoryItems(category: $category, search: $search) {\n      ...InventoryItemFields\n    }\n    inventorySummary {\n      belowParCount\n      openCountsCount\n      lastCount {\n        id\n        submittedAt\n        user {\n          id\n          name\n        }\n      }\n    }\n  }\n\n  fragment InventoryItemFields on InventoryItem {\n    id\n    name\n    category\n    unit\n    par\n    onHand\n    location\n    vendor\n    belowPar\n    recipe {\n      id\n      name\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query LinkableRecipes {\n    batches: recipes(kind: BATCH) {\n      id\n      name\n    }\n    preps: recipes(kind: PREP) {\n      id\n      name\n    }\n  }\n"): (typeof documents)["\n  query LinkableRecipes {\n    batches: recipes(kind: BATCH) {\n      id\n      name\n    }\n    preps: recipes(kind: PREP) {\n      id\n      name\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateInventoryItem($input: InventoryItemInput!) {\n    createInventoryItem(input: $input) {\n      inventoryItem {\n        ...InventoryItemFields\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation CreateInventoryItem($input: InventoryItemInput!) {\n    createInventoryItem(input: $input) {\n      inventoryItem {\n        ...InventoryItemFields\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateInventoryItem($id: ID!, $input: InventoryItemInput!) {\n    updateInventoryItem(id: $id, input: $input) {\n      inventoryItem {\n        ...InventoryItemFields\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateInventoryItem($id: ID!, $input: InventoryItemInput!) {\n    updateInventoryItem(id: $id, input: $input) {\n      inventoryItem {\n        ...InventoryItemFields\n      }\n      errors {\n        field\n        message\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ArchiveInventoryItem($id: ID!) {\n    archiveInventoryItem(id: $id) {\n      inventoryItem {\n        id\n        archived\n      }\n      errors {\n        message\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation ArchiveInventoryItem($id: ID!) {\n    archiveInventoryItem(id: $id) {\n      inventoryItem {\n        id\n        archived\n      }\n      errors {\n        message\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query OrderSheet {\n    orderSheet {\n      vendor\n      lines {\n        suggestedOrder\n        item {\n          id\n          name\n          unit\n          par\n          onHand\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query OrderSheet {\n    orderSheet {\n      vendor\n      lines {\n        suggestedOrder\n        item {\n          id\n          name\n          unit\n          par\n          onHand\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Recipe($slug: String!) {\n    recipe(slug: $slug) {\n      id\n      slug\n      name\n      kind\n      section\n      status\n      baseSpirit\n      description\n      priceCents\n      volumeOz\n      shelfLife\n      builds {\n        id\n        kind\n        label\n        yieldCount\n        style\n        glass\n        ice\n        garnish\n        instructions\n        notes\n        lines {\n          id\n          quantity\n          heavy\n          unit\n          ingredient\n          note\n          linkedRecipe {\n            id\n            slug\n            name\n            kind\n          }\n        }\n      }\n      usedIn {\n        id\n        slug\n        name\n      }\n      linkedRecipes {\n        id\n        slug\n        name\n        kind\n        shelfLife\n        builds {\n          id\n          label\n          yieldCount\n          instructions\n          lines {\n            id\n            quantity\n            heavy\n            unit\n            ingredient\n            note\n          }\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query Recipe($slug: String!) {\n    recipe(slug: $slug) {\n      id\n      slug\n      name\n      kind\n      section\n      status\n      baseSpirit\n      description\n      priceCents\n      volumeOz\n      shelfLife\n      builds {\n        id\n        kind\n        label\n        yieldCount\n        style\n        glass\n        ice\n        garnish\n        instructions\n        notes\n        lines {\n          id\n          quantity\n          heavy\n          unit\n          ingredient\n          note\n          linkedRecipe {\n            id\n            slug\n            name\n            kind\n          }\n        }\n      }\n      usedIn {\n        id\n        slug\n        name\n      }\n      linkedRecipes {\n        id\n        slug\n        name\n        kind\n        shelfLife\n        builds {\n          id\n          label\n          yieldCount\n          instructions\n          lines {\n            id\n            quantity\n            heavy\n            unit\n            ingredient\n            note\n          }\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query RecipeStaff($slug: String!) {\n    recipe(slug: $slug) {\n      id\n      updatedAt\n      updatedBy {\n        id\n        name\n      }\n      inventoryItems {\n        id\n        name\n        location\n      }\n      inventoryItem {\n        id\n        par\n        onHand\n        unit\n      }\n    }\n  }\n"): (typeof documents)["\n  query RecipeStaff($slug: String!) {\n    recipe(slug: $slug) {\n      id\n      updatedAt\n      updatedBy {\n        id\n        name\n      }\n      inventoryItems {\n        id\n        name\n        location\n      }\n      inventoryItem {\n        id\n        par\n        onHand\n        unit\n      }\n    }\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;