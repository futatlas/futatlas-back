import { UniqueEntityID } from './unique-entity-id.js';

export abstract class Entity<Props> {
  private readonly _id: UniqueEntityID;
  protected props: Props;

  protected constructor(props: Props, id?: UniqueEntityID) {
    this.props = props;
    this._id = id ?? new UniqueEntityID();
  }

  get id(): UniqueEntityID {
    return this._id;
  }

  equals(other?: Entity<unknown>): boolean {
    if (!other) {
      return false;
    }

    if (other === this) {
      return true;
    }

    return this._id.equals(other._id);
  }
}
